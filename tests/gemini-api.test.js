'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../background.js'), 'utf8');
const endpoint = 'https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent';
const apiKey = 'TEST_API_KEY_NOT_REAL';
const validResponse = {
  candidates: [{ content: { parts: [{ text: 'review result' }] } }]
};

function loadBackground(fetchImpl, timers = {}) {
  const browser = {
    storage: { local: { async get() { return {}; }, async set() {} } },
    runtime: { onInstalled: { addListener() {} } },
    composeAction: { onClicked: { addListener() {} } }
  };
  const context = vm.createContext({
    browser,
    URL,
    AbortController,
    fetch: fetchImpl,
    console: { log() {}, error() {} },
    setTimeout: timers.setTimeout || setTimeout,
    clearTimeout: timers.clearTimeout || clearTimeout
  });
  vm.runInContext(source, context);
  return context;
}

test('endpoint validation only permits the exact HTTPS Gemini generateContent endpoint', () => {
  const context = loadBackground(async () => {});
  assert.equal(context.GeminiApi.validateEndpoint(endpoint).valid, true);

  const rejected = [
    ['http://generativelanguage.googleapis.com/v1/models/test:generateContent', 'errorEndpointHttps'],
    ['https://generativelanguage.googleapis.com.evil.test/v1/models/test:generateContent', 'errorEndpointDomain'],
    ['https://generativelanguage.googleapis.com:8443/v1/models/test:generateContent', 'errorEndpointPort'],
    ['https://user@generativelanguage.googleapis.com/v1/models/test:generateContent', 'errorEndpointCredentials'],
    ['https://@generativelanguage.googleapis.com/v1/models/test:generateContent', 'errorEndpointCredentials'],
    ['https://:@generativelanguage.googleapis.com/v1/models/test:generateContent', 'errorEndpointCredentials'],
    ['https://generativelanguage.googleapis.com\\@evil.test/v1/models/test:generateContent', 'errorEndpointFormat'],
    [`${endpoint}?key=${apiKey}`, 'errorEndpointQuery'],
    [`${endpoint}?`, 'errorEndpointQuery'],
    [`${endpoint}#`, 'errorEndpointQuery'],
    ['https://generativelanguage.googleapis.com/custom', 'errorEndpointPath'],
    ['https://generativelanguage.googleapis.com/v1/models/test%2Fother:generateContent', 'errorEndpointPath']
  ];
  for (const [url, error] of rejected) {
    const result = context.GeminiApi.validateEndpoint(url);
    assert.equal(result.valid, false, url);
    assert.equal(result.error, error, url);
  }
});

test('shared request sends the API key only in the header and returns validated text', async () => {
  let request;
  const context = loadBackground(async (url, options) => {
    request = { url, options };
    return { ok: true, async text() { return JSON.stringify(validResponse); } };
  });

  assert.equal(await context.GeminiApi.request(endpoint, apiKey, 'A test prompt'), 'review result');
  assert.equal(request.url, endpoint);
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers['x-goog-api-key'], apiKey);
  assert.equal(request.options.headers['Content-Type'], 'application/json');
  assert.equal(request.options.redirect, 'error');
  assert.equal(request.options.credentials, 'omit');
  assert.equal(request.options.cache, 'no-store');
  assert.equal(JSON.parse(request.options.body).contents[0].parts[0].text, 'A test prompt');
  assert.equal(request.url.includes(apiKey), false);
  const noncanonical = endpoint.replace('generativelanguage.googleapis.com', 'GENERATIVELANGUAGE.GOOGLEAPIS.COM:443');
  await context.GeminiApi.request(noncanonical, apiKey, 'A test prompt');
  assert.equal(request.url, endpoint);
  const review = {
    systemInstruction: { parts: [{ text: 'System instructions' }] },
    contents: [{ parts: [{ text: 'Untrusted email' }] }]
  };
  await context.GeminiApi.request(endpoint, apiKey, review);
  assert.deepEqual(JSON.parse(request.options.body), review);
});

test('request failures return fixed error identifiers without response or request contents', async () => {
  const cases = [
    [401, 'errorApiAuthentication'],
    [403, 'errorApiAuthentication'],
    [404, 'errorApiModelUnavailable'],
    [429, 'errorApiRateLimit'],
    [500, 'errorApiServer'],
    [400, 'errorApiRequestFailed']
  ];
  for (const [status, error] of cases) {
    const context = loadBackground(async () => ({
      ok: false,
      status,
      async text() { throw new Error('RESPONSE_SECRET'); }
    }));
    await assert.rejects(
      context.GeminiApi.request(endpoint, apiKey, 'PRIVATE_EMAIL_CONTENT'),
      err => err.message === error &&
        !err.message.includes(apiKey) &&
        !err.message.includes('PRIVATE_EMAIL_CONTENT') &&
        !err.message.includes('RESPONSE_SECRET')
    );
  }
});

test('malformed, empty, and network responses are reported without raw errors', async () => {
  const responses = [
    [{ ok: true, async text() { return 'not json'; } }, 'errorApiInvalidResponse'],
    [{ ok: true, async text() { return '{"candidates":[{}]}'; } }, 'errorApiInvalidResponse'],
    [{ ok: true, async text() { return '{"candidates":[{"content":{"parts":[{"text":123}]}}]}'; } }, 'errorApiInvalidResponse'],
    [{ ok: true, async text() { return '{"candidates":[{"content":{"parts":[null]}}]}'; } }, 'errorApiInvalidResponse'],
    [{ ok: true, async text() { return '{"candidates":[]}'; } }, 'errorApiEmptyResponse'],
    [{ ok: true, async text() { return '{"candidates":[{"content":{"parts":[{"text":"  "}]}}]}'; } },
      'errorApiEmptyResponse']
  ];
  for (const [response, error] of responses) {
    const context = loadBackground(async () => response);
    await assert.rejects(context.GeminiApi.request(endpoint, apiKey, 'prompt'), { message: error });
  }

  const context = loadBackground(async () => {
    throw new Error(`${apiKey} PRIVATE_EMAIL_CONTENT`);
  });
  await assert.rejects(
    context.GeminiApi.request(endpoint, apiKey, 'PRIVATE_EMAIL_CONTENT'),
    { message: 'errorApiNetwork' }
  );
});

test('invalid API keys in structured 400 responses map to authentication without leaking content', async () => {
  const context = loadBackground(async () => ({
    ok: false, status: 400,
    async text() { return JSON.stringify({ error: { message: apiKey, details: [{ reason: 'API_KEY_INVALID' }] } }); }
  }));
  await assert.rejects(context.GeminiApi.request(endpoint, apiKey, 'prompt'), { message: 'errorApiAuthentication' });
  assert.equal(context.GeminiApi.messageId({ message: 'errorApi' + apiKey }), 'errorApiRequestFailed');
});

test('the 30-second timeout aborts a pending fetch before headers arrive', async () => {
  let onTimeout;
  const context = loadBackground((url, options) => new Promise((resolve, reject) => {
    options.signal.addEventListener('abort', () => reject(new Error('aborted')));
  }), {
    setTimeout(callback, duration) {
      assert.equal(duration, 30000);
      onTimeout = callback;
      return 1;
    },
    clearTimeout() {}
  });
  const request = context.GeminiApi.request(endpoint, apiKey, 'prompt');
  onTimeout();
  await assert.rejects(request, { message: 'errorApiTimeout' });
});

test('the 30-second timeout remains active while reading the response body', async () => {
  let onTimeout;
  let timeoutDuration;
  const context = loadBackground(async (url, options) => ({
    ok: true,
    text() {
      return new Promise((resolve, reject) => {
        const abort = () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        };
        if (options.signal.aborted) abort();
        else options.signal.addEventListener('abort', abort);
      });
    }
  }), {
    setTimeout(callback, duration) {
      onTimeout = callback;
      timeoutDuration = duration;
      return 1;
    },
    clearTimeout() {}
  });

  const request = context.GeminiApi.request(endpoint, apiKey, 'prompt');
  assert.equal(timeoutDuration, 30000);
  onTimeout();
  await assert.rejects(request, { message: 'errorApiTimeout' });
});

test('API error messages exist in all supported locales and the key field is masked', () => {
  const root = path.join(__dirname, '..');
  const messageIds = [
    'errorEndpointPort', 'errorEndpointCredentials', 'errorEndpointQuery', 'errorEndpointPath',
    'errorApiAuthentication', 'errorApiRateLimit', 'errorApiModelUnavailable', 'errorApiServer',
    'errorApiRequestFailed', 'errorApiInvalidResponse', 'errorApiEmptyResponse',
    'errorApiTimeout', 'errorApiNetwork'
  ];
  for (const locale of ['en', 'ja', 'de', 'fr', 'it', 'zh_CN']) {
    const messages = JSON.parse(fs.readFileSync(
      path.join(root, '_locales', locale, 'messages.json'), 'utf8'
    ));
    for (const id of messageIds) assert.ok(messages[id]?.message, `${locale}: ${id}`);
  }
  const options = fs.readFileSync(path.join(root, 'options.html'), 'utf8');
  assert.match(options, /<input type="password" id="api-key"/);
});
