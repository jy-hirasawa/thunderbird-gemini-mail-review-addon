const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const endpoint = id => `https://generativelanguage.googleapis.com/v1/models/${id}:generateContent`;
const oldEndpoint = endpoint('gemini-2.5-flash');
const defaultEndpoint = endpoint('gemini-3.5-flash-lite');

async function startup(data, failWrite = false) {
  const writes = [];
  const storage = {
    async get() { return { ...data }; },
    async set(values) {
      writes.push(values);
      if (failWrite) throw new Error('storage unavailable');
      Object.assign(data, values);
    },
    async remove(keys) { keys.forEach(key => delete data[key]); }
  };
  const browser = {
    storage: { local: storage },
    runtime: { onInstalled: { addListener() {} } },
    composeAction: { onClicked: { addListener() {} } }
  };
  const context = vm.createContext({ browser, console: { log() {}, error() {} } });
  vm.runInContext(source('background.js'), context);
  await context.modelMigration;
  return { context, browser, writes };
}

test('migration is atomic, preserves settings, and runs once', async () => {
  const data = { geminiApiEndpoint: oldEndpoint, geminiApiKey: 'key', cacheRetentionDays: 42 };
  const first = await startup(data);
  assert.equal(first.writes.length, 1);
  assert.equal(data.geminiApiEndpoint, defaultEndpoint);
  assert.equal(data.geminiModelMigrationV1, true);
  assert.equal(data.geminiApiKey, 'key');
  assert.equal(data.cacheRetentionDays, 42);
  data.geminiApiEndpoint = oldEndpoint;
  const second = await startup(data);
  assert.equal(second.writes.length, 0);
  assert.equal(data.geminiApiEndpoint, oldEndpoint);
});

test('fresh, custom, and malformed values are not overwritten', async () => {
  for (const value of [undefined, '', null, 123, 'https://example.com/custom']) {
    const data = { geminiApiEndpoint: value };
    const { context } = await startup(data);
    assert.equal(data.geminiApiEndpoint, value);
    assert.equal(data.geminiModelMigrationV1, true);
    assert.equal(context.GeminiModels.endpoint(context.GeminiModels.defaultId), defaultEndpoint);
  }
});

test('failed migration preserves settings and retries at next startup', async () => {
  const data = { geminiApiEndpoint: oldEndpoint, geminiApiKey: 'key' };
  await startup(data, true);
  assert.deepEqual(data, { geminiApiEndpoint: oldEndpoint, geminiApiKey: 'key' });
  await startup(data);
  assert.equal(data.geminiApiEndpoint, defaultEndpoint);
});

test('options synchronize model and endpoint and use it in the connection test', async () => {
  const data = { geminiApiKey: 'x'.repeat(39) };
  const { context: background, browser } = await startup(data);
  const elements = {};
  function element(id) {
    return elements[id] ||= {
      value: '', type: 'text', classList: { add() {}, remove() {} },
      listeners: {}, children: [],
      addEventListener(event, handler) { this.listeners[event] = handler; },
      appendChild(child) { this.children.push(child); },
      getAttribute() { return null; }
    };
  }
  const document = {
    getElementById: element,
    createElement: () => element(`option-${Math.random()}`),
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener() {}
  };
  let fetched;
  browser.runtime.getBackgroundPage = async () => background;
  browser.i18n = { getMessage: id => id };
  const context = vm.createContext({
    browser, document, URL, console, setTimeout() {},
    window: { CryptoUtils: { encryptSettings: async value => value } },
    fetch: async url => {
      fetched = url;
      return { ok: true, json: async () => ({ candidates: [{}] }) };
    }
  });
  vm.runInContext(source('options.js'), context);
  await context.loadSettings();
  assert.equal(element('gemini-model').value, 'gemini-3.5-flash-lite');
  element('gemini-model').value = 'gemini-2.5-flash';
  element('gemini-model').listeners.change();
  assert.equal(element('api-endpoint').value, oldEndpoint);
  await context.testConnection();
  assert.equal(fetched, oldEndpoint);
  await context.saveSettings();
  assert.equal(data.geminiApiEndpoint, oldEndpoint);
  element('api-endpoint').value = 'https://generativelanguage.googleapis.com/custom';
  element('api-endpoint').listeners.input();
  assert.equal(element('gemini-model').value, '');
  element('api-endpoint').value = defaultEndpoint;
  element('api-endpoint').listeners.input();
  assert.equal(element('gemini-model').value, 'gemini-3.5-flash-lite');
  background.modelMigration = Promise.resolve(false);
  element('save').disabled = true;
  element('test').disabled = true;
  await context.loadSettings();
  assert.equal(element('save').disabled, true);
  assert.equal(element('test').disabled, true);
  assert.equal(element('status').textContent, 'errorModelMigration');
});
