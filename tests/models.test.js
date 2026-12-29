const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { webcrypto } = require('node:crypto');

const root = path.join(__dirname, '..');
const source = name => fs.readFileSync(path.join(root, name), 'utf8');
const endpoint = id => `https://generativelanguage.googleapis.com/v1/models/${id}:generateContent`;
const oldEndpoint = endpoint('gemini-2.5-flash');
const defaultEndpoint = endpoint('gemini-3.5-flash-lite');
const flash38Endpoint = endpoint('gemini-3.8-flash');

async function startup(data, failWrite = false, fetchImpl = async () => {}) {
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
  const context = vm.createContext({
    browser, URL, AbortController, setTimeout, clearTimeout, fetch: fetchImpl,
    console: { log() {}, error() {} }
  });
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
  let fetched;
  let connectionPrompt;
  const { context: background, browser } = await startup(data, false, async (url, options) => {
    fetched = url;
    connectionPrompt = JSON.parse(options.body).contents[0].parts[0].text;
    return {
      ok: true,
      async text() {
        return JSON.stringify({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] });
      }
    };
  });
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
  browser.runtime.getBackgroundPage = async () => background;
  browser.i18n = { getMessage: id => id };
  const context = vm.createContext({
    browser, document, URL, console, setTimeout() {},
    window: { CryptoUtils: {
      encryptSettings: async value => value,
      decryptSettings: async value => value
    } },
    fetch: async url => {
      fetched = url;
      return {
        ok: true,
        text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] })
      };
    }
  });
  vm.runInContext(source('options.js'), context);
  await context.saveSettings();
  assert.equal(data.geminiApiEndpoint, undefined);
  assert.equal(element('status').textContent, 'errorSettingsNotLoaded');
  await context.loadSettings();
  assert.equal(element('gemini-model').value, 'gemini-3.5-flash-lite');
  assert.equal(element('exclude-recipients').checked, true);
  assert.equal(element('exclude-quoted-text').checked, true);
  assert.equal(element('exclude-signature').checked, true);
  assert.equal(element('mask-email-addresses').checked, false);
  assert.equal(element('mask-phone-numbers').checked, false);
  assert.equal(element('preview-before-send').checked, true);
  assert.equal(element('cache-enabled').checked, true);
  const modelIds = element('gemini-model').children.map(option => option.value);
  assert.deepEqual(modelIds, ['gemini-3.5-flash-lite', 'gemini-3.8-flash', '']);
  element('gemini-model').value = 'gemini-3.8-flash';
  element('gemini-model').listeners.change();
  assert.equal(element('api-endpoint').value, flash38Endpoint);
  await context.testConnection();
  assert.equal(fetched, flash38Endpoint);
  assert.equal(connectionPrompt, 'Reply with OK.');
  await context.saveSettings();
  assert.equal(data.geminiApiEndpoint, flash38Endpoint);
  assert.equal(data.excludeRecipients, true);
  assert.equal(data.maskEmailAddresses, false);
  data.geminiCache = { old: 'cached' };
  data.lastCheckedHashes = { '1': { hash: 'old' } };
  element('cache-enabled').checked = false;
  await context.saveSettings();
  assert.equal(data.cacheEnabled, false);
  assert.equal(data.geminiCache, undefined);
  assert.equal(data.lastCheckedHashes, undefined);
  element('cache-enabled').checked = true;
  await context.saveSettings();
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
  element('api-key').value = 'x'.repeat(39);
  element('api-endpoint').value = defaultEndpoint;
  element('cache-retention-days').value = '7';
  let blockedRequests = 0;
  context.fetch = async () => { blockedRequests++; };
  await element('api-key').listeners.keypress({ key: 'Enter' });
  await context.saveSettings();
  await context.testConnection();
  assert.equal(data.geminiApiEndpoint, flash38Endpoint);
  assert.equal(blockedRequests, 0);
});

test('popup scopes cache by endpoint and sends selected endpoint for email review', async () => {
  const selectedEndpoint = endpoint('gemini-3.8-flash');
  const data = {
    geminiApiKey: 'x'.repeat(39),
    geminiApiEndpoint: selectedEndpoint,
    previewBeforeSend: false,
    geminiCache: {},
    lastCheckedHashes: {
      '42': { hash: 'old-cache-id', apiEndpoint: defaultEndpoint, version: 1 }
    }
  };
  let migrationSucceeded = true;
  let cacheMutationQueue = Promise.resolve();
  let cacheWriteGeneration = 0;
  const storageChangeListeners = [];
  const notifyStorageChanged = changes => {
    for (const listener of storageChangeListeners) listener(changes, 'local');
  };
  const withCacheMutation = operation => {
    const result = cacheMutationQueue.then(operation);
    cacheMutationQueue = result.catch(() => {});
    return result;
  };
  const invalidateCacheWrites = () => ++cacheWriteGeneration;
  storageChangeListeners.push(changes => {
    if ((changes.geminiCache && changes.geminiCache.newValue === undefined) ||
        (changes.lastCheckedHashes && changes.lastCheckedHashes.newValue === undefined) ||
        ['cacheEnabled', 'cacheRetentionDays', 'geminiApiEndpoint',
          'excludeRecipients', 'excludeQuotedText', 'excludeSignature',
          'maskEmailAddresses', 'maskPhoneNumbers', 'previewBeforeSend',
          'customPrompt', 'customPromptTemplates', 'customPromptTemplatesEncrypted']
          .some(key => changes[key])) {
      invalidateCacheWrites();
    }
  });
  const browser = {
    storage: {
      local: {
        async get(keys) {
          const names = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(names.map(key => [key, data[key]]));
        },
        async set(values) {
          const changes = {};
          for (const [key, value] of Object.entries(values)) {
            if (data[key] !== value) changes[key] = { oldValue: data[key], newValue: value };
          }
          Object.assign(data, values);
          if (Object.keys(changes).length) notifyStorageChanged(changes);
        },
        async remove(keys) {
          const changes = {};
          for (const key of keys) {
            if (Object.hasOwn(data, key)) {
              changes[key] = { oldValue: data[key], newValue: undefined };
              delete data[key];
            }
          }
          if (Object.keys(changes).length) notifyStorageChanged(changes);
        }
      },
      onChanged: { addListener(listener) { storageChangeListeners.push(listener); } }
    },
    runtime: {
      async getBackgroundPage() {
        return {
          modelMigration: Promise.resolve(migrationSucceeded),
          withCacheMutation,
          getCacheWriteGeneration: () => cacheWriteGeneration,
          invalidateCacheWrites,
          GeminiModels: { defaultId: 'gemini-3.5-flash-lite', endpoint },
          GeminiApi: {
            validateEndpoint: url => url === selectedEndpoint
              ? { valid: true, url } : { valid: false, error: 'errorEndpointQuery' },
            messageId: error => error.message === 'errorApiTimeout' ? error.message : 'errorApiRequestFailed',
            async request(url) {
              requestedEndpoint = url;
                if (failRequest) throw new Error('errorApiTimeout');
              return 'review';
            }
          }
        };
      }
    },
    i18n: { getMessage: id => id }
  };
  const elements = {};
  const element = id => elements[id] ||= {
    value: '', textContent: '', style: { display: '' },
    listeners: {},
    addEventListener(event, handler) { this.listeners[event] = handler; },
    classList: { add() {}, remove() {} }
  };
  const documentListeners = {};
  const document = {
    getElementById: element,
    querySelectorAll: () => [],
    querySelector: () => null,
    addEventListener(event, handler) { documentListeners[event] = handler; }
  };
  const displayed = [];
  const errors = [];
  let requestedEndpoint;
  let failRequest = false;
  const context = vm.createContext({
    browser, document, console, crypto: webcrypto, TextEncoder, URL, URLSearchParams,
    window: {
      location: { search: '' },
      CryptoUtils: {
        async encryptCacheData(value) { return JSON.stringify(value); },
        async decryptCacheData(value) { return JSON.parse(value); },
        async decryptSettings(value) { return value; }
      }
    },
    fetch: async () => { throw new Error('The popup must not issue API requests directly'); },
    setTimeout() {}
  });
  vm.runInContext(source('popup.js'), context);
  context.getCurrentComposeTab = async () => ({ id: 42 });
  context.getComposeDetails = async () => ({ subject: 'subject', to: 'to', plainTextBody: 'body' });
  const displayResults = context.displayResults;
  const checkForCachedResults = context.checkForCachedResults;
  context.displayResults = (...args) => displayed.push(args);
  const displayError = context.displayError;
  context.displayError = message => {
    errors.push(message);
    displayError(message);
  };
  const prompt = context.buildGeminiPrompt(
    { subject: 'subject', to: 'to', body: 'body' }, '', await context.getPrivacySettings()
  );
  const emailId = await context.generateEmailId(prompt);
  const oldCacheId = await context.generateModelCacheId(emailId, oldEndpoint);
  const defaultCacheId = await context.generateModelCacheId(emailId, defaultEndpoint);
  data.geminiCache[oldCacheId] = JSON.stringify({
    response: 'obsolete review', timestamp: Date.now(), customPrompt: ''
  });
  data.geminiCache[defaultCacheId] = JSON.stringify({
    response: 'previous model review', timestamp: Date.now(), customPrompt: ''
  });
  data.lastCheckedHashes['42'].hash = defaultCacheId;
  await context.checkForCachedResults();
  assert.equal(displayed.length, 0);
  await context.analyzeEmail();
  assert.equal(requestedEndpoint, selectedEndpoint);
  assert.equal(displayed.at(-1)[0], 'review');
  const newCacheId = (await context.buildRequestIdentity(
    { subject: 'subject', to: 'to', plainTextBody: 'body' }, '', selectedEndpoint,
    await context.getPrivacySettings()
  )).cacheId;
  assert.notEqual(newCacheId, defaultCacheId);
  assert.notEqual(newCacheId, oldCacheId);
  assert.ok(data.geminiCache[newCacheId]);
  failRequest = true;
  await context.analyzeEmail(true);
  assert.equal(errors.at(-1), 'errorApiTimeout');
  assert.equal(element('loading').style.display, 'none');
  failRequest = false;
  await context.analyzeEmail(true);
  assert.equal(displayed.at(-1)[0], 'review');
  context.localizeUI = () => {};
  context.loadCustomPromptTemplates = async () => {};
  context.updateTemplateSelectorOptions = async () => {};
  context.handleTemplateChange = () => {};
  context.checkForCachedResults = async () => false;
  context.displayResults = displayResults;
  await documentListeners.DOMContentLoaded();
  let closed = 0;
  context.window.close = () => { closed++; };
  context.window.focus = () => { throw new Error('Closing review must not force focus'); };
  const originalBrowser = context.browser;
  context.browser = new Proxy({}, {
    get() { throw new Error('Closing review must not call browser APIs'); }
  });
  element('close-review').listeners.click();
  assert.equal(closed, 1);
  context.browser = originalBrowser;
  element('custom-prompt-edit-initial').value = 'saved prompt';
  delete data.geminiCache[newCacheId];
  failRequest = true;
  await element('analyze').listeners.click();
  assert.equal(element('prompt-section').style.display, 'block');
  assert.equal(element('custom-prompt-edit-initial').value, 'saved prompt');
  assert.equal(element('error').style.display, 'block');
  failRequest = false;
  await element('analyze').listeners.click();
  assert.equal(element('error').style.display, 'none');
  assert.equal(element('results').style.display, 'block');
  element('custom-prompt-edit').value = 'edited prompt';
  failRequest = true;
  await element('re-request').listeners.click();
  assert.equal(element('results').style.display, 'block');
  assert.equal(element('custom-prompt-edit').value, 'edited prompt');
  failRequest = false;
  await element('re-request').listeners.click();
  assert.equal(element('error').style.display, 'none');
  assert.equal(element('custom-prompt-edit').value, 'edited prompt');
  const invalidEndpoint = `${selectedEndpoint}?key=TEST_SECRET`;
  data.geminiApiEndpoint = invalidEndpoint;
  const previousHashes = JSON.stringify(data.lastCheckedHashes);
  assert.equal(await checkForCachedResults(), false);
  await context.analyzeEmail(true);
  assert.equal(data.geminiApiEndpoint, invalidEndpoint);
  assert.equal(JSON.stringify(data.lastCheckedHashes), previousHashes);
  assert.equal(requestedEndpoint, selectedEndpoint);
  data.geminiApiEndpoint = selectedEndpoint;
  migrationSucceeded = false;
  context.checkForCachedResults = async () => {
    await context.getActiveApiEndpoint();
    return false;
  };
  assert.equal(await context.checkForCachedResults(), false);
  await context.analyzeEmail();
  assert.deepEqual(errors, [
    'errorApiTimeout', 'errorApiTimeout', 'errorApiTimeout', 'errorEndpointQuery',
    'errorEndpointQuery', 'errorModelMigration', 'errorModelMigration'
  ]);
  assert.equal(requestedEndpoint, selectedEndpoint);
});
