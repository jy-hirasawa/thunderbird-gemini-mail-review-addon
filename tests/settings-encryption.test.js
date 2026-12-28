'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const endpoint = 'https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent';
const silentConsole = { log() {}, warn() {}, error() {} };

async function setup(initial = {}) {
  const data = structuredClone(initial);
  const writes = [];
  const removed = [];
  let failSet = () => false;
  const browser = {
    storage: {
      local: {
        async get(keys) {
          const names = typeof keys === 'string' ? [keys] : keys;
          return Object.fromEntries(names.filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]]));
        },
        async set(values) {
          if (failSet(values)) throw new Error('test storage failure');
          writes.push(structuredClone(values));
          Object.assign(data, structuredClone(values));
        },
        async remove(keys) {
          removed.push([...keys]);
          keys.forEach(key => delete data[key]);
        }
      },
      onChanged: { addListener() {} }
    },
    runtime: { id: 'test-addon@example.invalid', onInstalled: { addListener() {} } },
    composeAction: { onClicked: { addListener() {} } },
    i18n: { getMessage: id => id }
  };
  const background = vm.createContext({
    browser, crypto: webcrypto, URL, AbortController, setTimeout, clearTimeout,
    atob, btoa, console: silentConsole
  });
  vm.runInContext(source('background.js'), background);
  await background.modelMigration;
  browser.runtime.getBackgroundPage = async () => background;

  function cryptoWindow() {
    const context = vm.createContext({
      browser, crypto: webcrypto, TextEncoder, TextDecoder, atob, btoa,
      window: {}, console: silentConsole
    });
    vm.runInContext(source('crypto-utils.js'), context);
    return context.window.CryptoUtils;
  }

  function optionsWindow(utils = cryptoWindow()) {
    const elements = {};
    function element(id) {
      return elements[id] ||= {
        value: '', type: 'text', checked: false, children: [], listeners: {},
        classList: { add() {}, remove() {} },
        addEventListener(event, handler) { this.listeners[event] = handler; },
        appendChild(child) { this.children.push(child); },
        getAttribute() { return null; }
      };
    }
    const document = {
      getElementById: element, createElement: () => ({}), querySelectorAll: () => [],
      querySelector: () => null, addEventListener() {}
    };
    const context = vm.createContext({
      browser, document, window: { CryptoUtils: utils }, console: silentConsole,
      setTimeout() {}
    });
    vm.runInContext(source('options.js'), context);
    return { context, element, utils };
  }

  return {
    data, writes, removed, browser, background, cryptoWindow, optionsWindow,
    failSetsWhen(predicate) { failSet = predicate; }
  };
}

test('concurrent first encryption uses one salt across windows and decrypts both values', async () => {
  const env = await setup();
  const first = env.cryptoWindow();
  const second = env.cryptoWindow();
  const [one, two] = await Promise.all([
    first.encryptSettings('first'), second.encryptSettings('second')
  ]);
  assert.equal(env.writes.filter(write => 'profileEncryptionSalt' in write).length, 1);
  assert.deepEqual(await Promise.all([second.decryptSettings(one), first.decryptSettings(two)]), ['first', 'second']);
});

test('concurrent saves in multiple windows and sequential saves keep a single usable salt', async () => {
  const env = await setup({ geminiApiEndpoint: endpoint });
  const first = env.optionsWindow();
  const second = env.optionsWindow();
  await Promise.all([first.context.loadSettings(), second.context.loadSettings()]);
  first.element('api-key').value = 'first test key';
  first.element('custom-prompt-1').value = 'first template';
  second.element('api-key').value = 'second test key';
  second.element('custom-prompt-1').value = 'second template';
  await Promise.all([first.context.saveSettings(), second.context.saveSettings()]);
  const key = await first.utils.decryptSettings(env.data.geminiApiKeyEncrypted);
  const templates = await first.utils.decryptSettings(env.data.customPromptTemplatesEncrypted);
  assert.equal(key, 'second test key');
  assert.equal(templates.template1.content, 'second template');
  assert.equal(env.writes.filter(write => 'profileEncryptionSalt' in write).length, 1);
  const salt = env.data.profileEncryptionSalt;
  first.element('api-key').value = 'third test key';
  first.element('custom-prompt-1').value = 'third template';
  await first.context.saveSettings();
  assert.equal(env.data.profileEncryptionSalt, salt);
  assert.equal(await second.utils.decryptSettings(env.data.geminiApiKeyEncrypted), 'third test key');
  assert.equal((await second.utils.decryptSettings(env.data.customPromptTemplatesEncrypted)).template1.content, 'third template');
});

test('existing salt and ciphertext remain compatible during concurrent encryption and decryption', async () => {
  const salt = btoa(String.fromCharCode(...new Uint8Array(16).fill(42)));
  const env = await setup({ profileEncryptionSalt: salt });
  const first = env.cryptoWindow();
  const second = env.cryptoWindow();
  const old = await first.encryptSettings('existing');
  const [oldValue, fresh] = await Promise.all([
    second.decryptSettings(old), first.encryptSettings('new')
  ]);
  assert.equal(oldValue, 'existing');
  assert.equal(await second.decryptSettings(fresh), 'new');
  assert.equal(env.data.profileEncryptionSalt, salt);
  assert.equal(env.writes.filter(write => 'profileEncryptionSalt' in write).length, 0);
});

test('legacy settings are removed only after encrypted settings are saved', async () => {
  const env = await setup({
    geminiApiKey: 'legacy key', geminiApiEndpoint: endpoint,
    customPrompt: 'legacy prompt'
  });
  const win = env.optionsWindow();
  await win.context.loadSettings();
  await win.context.saveSettings();
  assert.equal(await win.utils.decryptSettings(env.data.geminiApiKeyEncrypted), 'legacy key');
  assert.equal((await win.utils.decryptSettings(env.data.customPromptTemplatesEncrypted)).template1.content, 'legacy prompt');
  assert.equal(env.data.geminiApiKey, undefined);
  assert.equal(env.data.customPrompt, undefined);
  assert.equal(win.element('status').textContent, 'successSaved');
});

test('encryption and storage failures preserve existing settings and allow retry', async () => {
  for (const failure of ['encryption', 'storage']) {
    const env = await setup({ geminiApiKey: 'legacy key', customPrompt: 'legacy prompt', geminiApiEndpoint: endpoint });
    const utils = env.cryptoWindow();
    const encrypt = utils.encryptSettings;
    if (failure === 'encryption') utils.encryptSettings = async () => { throw new Error('test'); };
    if (failure === 'storage') env.failSetsWhen(values => 'geminiApiKeyEncrypted' in values);
    const win = env.optionsWindow(utils);
    await win.context.loadSettings();
    await win.context.saveSettings();
    assert.equal(win.element('status').textContent, 'errorSaving');
    assert.equal(env.data.geminiApiKey, 'legacy key');
    assert.equal(env.data.customPrompt, 'legacy prompt');
    assert.equal(env.data.geminiApiKeyEncrypted, undefined);
    assert.equal(env.removed.length, 0);
    utils.encryptSettings = encrypt;
    env.failSetsWhen(() => false);
    await win.context.saveSettings();
    assert.equal(win.element('status').textContent, 'successSaved');
    assert.equal(await utils.decryptSettings(env.data.geminiApiKeyEncrypted), 'legacy key');
  }
});

test('missing and malformed salts do not replace encrypted settings or generate a salt', async () => {
  for (const salt of [undefined, '', null, 'invalid', btoa('short')]) {
    const initial = {
      geminiApiKeyEncrypted: 'existing ciphertext',
      customPromptTemplatesEncrypted: 'existing templates',
      geminiApiKey: 'legacy key', geminiApiEndpoint: endpoint
    };
    if (salt !== undefined) initial.profileEncryptionSalt = salt;
    const env = await setup(initial);
    const utils = env.cryptoWindow();
    await assert.rejects(utils.encryptSettings('new'));
    await assert.rejects(utils.decryptSettings('existing ciphertext'));
    const win = env.optionsWindow(utils);
    await win.context.loadSettings();
    assert.equal(win.element('status').textContent, 'errorEncryptedSettings');
    await win.context.saveSettings();
    assert.equal(env.data.geminiApiKeyEncrypted, initial.geminiApiKeyEncrypted);
    assert.equal(env.data.customPromptTemplatesEncrypted, initial.customPromptTemplatesEncrypted);
    assert.equal(env.data.profileEncryptionSalt, salt);
    assert.equal(env.data.geminiApiKey, 'legacy key');
    assert.equal(env.writes.filter(write => 'profileEncryptionSalt' in write).length, 0);
  }
});

test('failed salt initialization retries without storing a different salt', async () => {
  const env = await setup();
  const utils = env.cryptoWindow();
  env.failSetsWhen(values => 'profileEncryptionSalt' in values);
  await assert.rejects(utils.encryptSettings('data'));
  assert.equal(env.data.profileEncryptionSalt, undefined);
  env.failSetsWhen(() => false);
  const encrypted = await utils.encryptSettings('data');
  assert.equal(await utils.decryptSettings(encrypted), 'data');
  assert.equal(env.writes.filter(write => 'profileEncryptionSalt' in write).length, 1);
});

test('undecryptable templates block settings saves without falling back to legacy values', async () => {
  const env = await setup({ geminiApiEndpoint: endpoint });
  const utils = env.cryptoWindow();
  env.data.geminiApiKeyEncrypted = await utils.encryptSettings('valid key');
  env.data.customPromptTemplatesEncrypted = 'invalid ciphertext';
  env.data.customPrompt = 'legacy prompt';
  const win = env.optionsWindow(utils);
  await win.context.loadSettings();
  assert.equal(win.element('status').textContent, 'errorEncryptedSettings');
  await win.context.saveSettings();
  assert.equal(env.data.customPromptTemplatesEncrypted, 'invalid ciphertext');
  assert.equal(env.data.customPrompt, 'legacy prompt');
  assert.equal(env.removed.length, 0);
});
