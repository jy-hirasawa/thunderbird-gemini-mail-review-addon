'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const source = fs.readFileSync(path.join(__dirname, '../popup.js'), 'utf8');
const backgroundSource = fs.readFileSync(path.join(__dirname, '../background.js'), 'utf8');

function loadBackground() {
  const browser = {
    storage: { local: { async get() { return {}; }, async set() {} } },
    runtime: { onInstalled: { addListener() {} } },
    composeAction: { onClicked: { addListener() {} } }
  };
  const context = vm.createContext({
    browser,
    URL,
    AbortController,
    fetch: async () => {},
    console: { log() {}, error() {} },
    setTimeout,
    clearTimeout
  });
  vm.runInContext(backgroundSource, context);
  return context;
}

function loadPopup({ data = {}, cryptoUtils = {}, runtime = {} } = {}) {
  let storageListener;
  const writes = [];
  const reads = [];
  const elements = new Map();
  const browser = {
    storage: {
      local: {
        async get(keys) {
          reads.push(keys);
          const names = Array.isArray(keys) ? keys : [keys];
          return Object.fromEntries(names.map(key => [key, data[key]]));
        },
        async set(values) {
          writes.push(values);
          Object.assign(data, values);
        },
        async remove(keys) {
          for (const key of keys) delete data[key];
        }
      },
      onChanged: { addListener(listener) { storageListener = listener; } }
    },
    i18n: { getMessage: id => id }
  };
  if (runtime) browser.runtime = runtime;
  const document = {
    addEventListener() {},
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, {
          value: '',
          textContent: '',
          style: { display: 'none' },
          listeners: new Map(),
          addEventListener(name, listener) { this.listeners.set(name, listener); },
          removeEventListener(name, listener) {
            if (this.listeners.get(name) === listener) this.listeners.delete(name);
          }
        });
      }
      return elements.get(id);
    }
  };
  const context = vm.createContext({
    browser,
    document,
    window: { CryptoUtils: cryptoUtils },
    crypto: webcrypto,
    TextEncoder,
    console: { log() {}, warn() {}, error() {} }
  });
  vm.runInContext(source, context);
  return { context, data, elements, reads, writes, change: (...args) => storageListener(...args) };
}

const privacyDefaults = {
  excludeRecipients: true,
  excludeQuotedText: true,
  excludeSignature: true,
  maskEmailAddresses: false,
  maskPhoneNumbers: false,
  previewBeforeSend: true,
  cacheEnabled: true
};

test('missing privacy settings use safe defaults without replacing saved choices', async () => {
  const { context } = loadPopup({ data: { maskEmailAddresses: true } });
  assert.deepEqual({ ...await context.getPrivacySettings() }, {
    ...privacyDefaults,
    maskEmailAddresses: true
  });
});

test('privacy and preview labels are available in all supported locales', () => {
  const keys = [
    'privacySettingsLabel', 'excludeRecipientsLabel', 'excludeQuotedTextLabel',
    'excludeSignatureLabel', 'maskEmailAddressesLabel', 'maskPhoneNumbersLabel',
    'previewBeforeSendLabel', 'cacheEnabledLabel', 'privacyLimitationsDescription',
    'previewHeading', 'previewModelLabel', 'previewPromptLabel',
    'previewApproveButton', 'previewCancelButton'
  ];
  for (const locale of ['en', 'ja', 'de', 'fr', 'it', 'zh_CN']) {
    const messages = JSON.parse(fs.readFileSync(
      path.join(__dirname, '../_locales', locale, 'messages.json'), 'utf8'
    ));
    for (const key of keys) assert.ok(messages[key]?.message, `${locale}: ${key}`);
  }
});

test('privacy processing excludes recipients, quoted text, and signatures and masks configured data', () => {
  const { context } = loadPopup();
  const message = {
    subject: 'Contact alice@example.com',
    to: 'Alice <alice@example.com>',
    body: 'Please call +1 (212) 555-0198 or contact help@example.org.\n-- \nAlice Example\nOn Monday, Alice wrote:\n> old text'
  };
  const prompt = context.buildGeminiPrompt(message, 'Reply to alice@example.com', {
    ...privacyDefaults,
    maskEmailAddresses: true,
    maskPhoneNumbers: true
  });
  assert.match(prompt, /Body:\nPlease call \[phone number\] or contact \[email address\]\./);
  assert.doesNotMatch(prompt, /alice@example\.com|old text|Alice Example|\nTo:/);
  assert.match(prompt, /\[email address\]/);
  assert.equal(message.body.includes('old text'), true);

  const included = context.buildGeminiPrompt(message, '', {
    ...privacyDefaults,
    excludeRecipients: false,
    excludeQuotedText: false,
    excludeSignature: false
  });
  assert.match(included, /To: Alice <alice@example\.com>/);
  assert.match(included, /> old text/);
  assert.match(included, /Alice Example/);
});

test('quoted message headers and HTML body content are converted without changing compose data', () => {
  const { context } = loadPopup();
  assert.equal(
    context.removeQuotedText(    'New reply\n\n-----Original Message-----\nFrom: a@example.com\nOld text'),
    'New reply'
  );
  assert.equal(context.removeSignature('Message\n\nSent from my phone\nSignature'), 'Message');
  assert.equal(context.removeQuotedText('Nouvelle réponse\n\nLe lundi, Alice a écrit :\nAncien texte'), 'Nouvelle réponse');
  assert.equal(context.maskPhoneNumbers('番号：０９０－１２３４－５６７８'), '番号：[phone number]');

  const textNode = text => ({ nodeType: 3, nodeValue: text });
  const element = (tagName, ...childNodes) => ({ nodeType: 1, tagName, childNodes });
  const body = element('BODY',
    element('P', textNode('First paragraph')),
    element('P', textNode('Second'), element('BR'), textNode('line')),
    element('SCRIPT', textNode('not shown'))
  );
  class TestDOMParser {
    parseFromString() {
      return {
        body,
        querySelectorAll: () => [{ remove() { body.childNodes.pop(); } }]
      };
    }
  }
  context.DOMParser = TestDOMParser;
  assert.equal(context.extractPlainText('<p>ignored fake source</p>'), 'First paragraph\nSecond\nline');
});

test('preview renders the exact request and resolves approval or cancellation', async () => {
  const { context, elements } = loadPopup();
  const previewPromise = context.requestPreviewApproval(
    'Email body with [email address]', 'https://generativelanguage.googleapis.com/v1/models/gemini-3.8-flash:generateContent'
  );
  assert.equal(elements.get('preview-model').textContent, 'gemini-3.8-flash');
  assert.equal(elements.get('preview-prompt').textContent, 'Email body with [email address]');
  assert.equal(elements.get('request-preview').style.display, 'block');
  elements.get('approve-request').listeners.get('click')();
  assert.equal(await previewPromise, true);

  const cancelPromise = context.requestPreviewApproval('prompt', 'endpoint');
  elements.get('cancel-request').listeners.get('click')();
  assert.equal(await cancelPromise, false);
  assert.equal(elements.get('request-preview').style.display, 'none');
});

test('email review makes no API request until the displayed prompt is approved', async () => {
  const endpoint = 'https://generativelanguage.googleapis.com/v1/models/gemini-3.8-flash:generateContent';
  const calls = [];
  const background = {
    modelMigration: Promise.resolve(true),
    GeminiModels: { defaultId: 'gemini-3.8-flash', endpoint: () => endpoint },
    GeminiApi: {
      validateEndpoint: value => ({ valid: true, url: value }),
      async request(...args) {
        calls.push(args);
        return 'review';
      }
    }
  };
  const create = () => {
    const popup = loadPopup({
      data: {
        geminiApiKey: 'PREVIEW_TEST_KEY',
        geminiApiEndpoint: endpoint,
        previewBeforeSend: true,
        cacheEnabled: false
      },
      runtime: { async getBackgroundPage() { return background; } }
    });
    popup.context.getCurrentComposeTab = async () => ({ id: 8 });
    popup.context.getComposeDetails = async () => ({
      subject: 'Subject',
      to: ['person@example.org'],
      plainTextBody: 'Draft body'
    });
    popup.context.displayResults = () => {};
    return popup;
  };

  const approved = create();
  const approvedReview = approved.context.analyzeEmail(false, true);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(calls.length, 0);
  assert.ok(approved.elements.has('request-preview'));
  const previewPrompt = approved.elements.get('preview-prompt').textContent;
  assert.match(previewPrompt, /Draft body/);
  assert.doesNotMatch(previewPrompt, /person@example\.org|PREVIEW_TEST_KEY/);
  approved.elements.get('approve-request').listeners.get('click')();
  await approvedReview;
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2], previewPrompt);

  const cancelled = create();
  const cancelledReview = cancelled.context.analyzeEmail(false, true);
  await new Promise(resolve => setTimeout(resolve, 20));
  cancelled.elements.get('cancel-request').listeners.get('click')();
  await cancelledReview;
  assert.equal(calls.length, 1);
});

test('cache disabled skips reads and an in-flight save cannot recreate cache after disabling', async () => {
  const data = { cacheEnabled: false };
  const disabled = loadPopup({ data });
  assert.equal(await disabled.context.getCachedResponse('old'), null);
  assert.equal(disabled.reads.length, 1);
  assert.deepEqual(disabled.reads[0], 'cacheEnabled');
  assert.equal(disabled.writes.length, 0);

  let finishEncryption;
  let encryptionStarted;
  const started = new Promise(resolve => { encryptionStarted = resolve; });
  const encryption = new Promise(resolve => { finishEncryption = resolve; });
  const active = loadPopup({
    data: { cacheEnabled: true, geminiCache: {} },
    cryptoUtils: {
      async encryptCacheData(value) {
        encryptionStarted();
        await encryption;
        return JSON.stringify(value);
      }
    }
  });
  const saving = active.context.saveCachedResponse('cache-id', 'review', 0);
  await started;
  active.data.cacheEnabled = false;
  active.change({ cacheEnabled: { oldValue: true, newValue: false } }, 'local');
  finishEncryption();
  await saving;
  assert.equal(active.writes.some(write => Object.hasOwn(write, 'geminiCache')), false);
});

test('cache schema migration clears legacy entries once', async () => {
  const { context, data } = loadPopup({
    data: {
      cacheEnabled: true,
      geminiCache: { legacy: 'encrypted' },
      lastCheckedHashes: { '3': { hash: 'legacy-hash' } }
    }
  });
  await context.ensureCurrentCacheSchema();
  assert.equal(data.geminiCache, undefined);
  assert.equal(data.lastCheckedHashes, undefined);
  assert.equal(data.privacyCacheSchemaVersion, 2);

  data.geminiCache = { current: 'new entry' };
  await context.ensureCurrentCacheSchema();
  assert.deepEqual(data.geminiCache, { current: 'new entry' });
});

test('cache updates from multiple popup windows are serialized and merged', async () => {
  const data = { cacheEnabled: true, geminiCache: {}, privacyCacheSchemaVersion: 2 };
  const background = loadBackground();
  const runtime = { async getBackgroundPage() { return background; } };
  const cryptoUtils = {
    async encryptCacheData(value) { return JSON.stringify(value); },
    async decryptCacheData(value) { return JSON.parse(value); }
  };
  const first = loadPopup({ data, runtime, cryptoUtils });
  const second = loadPopup({ data, runtime, cryptoUtils });

  await Promise.all([
    first.context.saveCachedResponse('first', 'first response', 0),
    second.context.saveCachedResponse('second', 'second response', 0)
  ]);
  assert.deepEqual(Object.keys(data.geminiCache).sort(), ['first', 'second']);
  assert.deepEqual(Object.keys(JSON.parse(data.geminiCache.first)).sort(), ['response', 'timestamp']);
});

test('clearing cache invalidates a request that was already saving', async () => {
  const data = { cacheEnabled: true, geminiCache: {}, privacyCacheSchemaVersion: 2 };
  const background = loadBackground();
  let finishEncryption;
  let encryptionStarted;
  const started = new Promise(resolve => { encryptionStarted = resolve; });
  const encryption = new Promise(resolve => { finishEncryption = resolve; });
  const popup = loadPopup({
    data,
    runtime: { async getBackgroundPage() { return background; } },
    cryptoUtils: {
      async encryptCacheData(value) {
        encryptionStarted();
        await encryption;
        return JSON.stringify(value);
      }
    }
  });
  const generation = background.getCacheWriteGeneration();
  const saving = popup.context.saveCachedResponse('review', 'response', 0, generation, background);
  await started;
  background.invalidateCacheWrites();
  const clearing = background.withCacheMutation(() =>
    popup.context.browser.storage.local.remove(['geminiCache', 'lastCheckedHashes'])
  );
  finishEncryption();
  await Promise.all([saving, clearing]);
  assert.equal(data.geminiCache, undefined);
});
