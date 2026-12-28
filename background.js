// Background script for Gemini Mail Review add-on
console.log("Gemini Mail Review add-on loaded");

var GeminiModels = {
  ids: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
  defaultId: 'gemini-3.5-flash-lite',
  endpoint(id) {
    return `https://generativelanguage.googleapis.com/v1/models/${id}:generateContent`;
  }
};

var cacheMutationQueue = Promise.resolve();
var cacheWriteGeneration = 0;
var withCacheMutation = operation => {
  const result = cacheMutationQueue.then(operation);
  cacheMutationQueue = result.catch(() => {});
  return result;
};
var getCacheWriteGeneration = () => cacheWriteGeneration;
var invalidateCacheWrites = () => ++cacheWriteGeneration;

var settingsMutationQueue = Promise.resolve();
var withSettingsMutation = operation => {
  const result = settingsMutationQueue.then(operation);
  settingsMutationQueue = result.catch(() => {});
  return result;
};

var profileSaltQueue = Promise.resolve();
var getProfileEncryptionSalt = (allowCreate = true) => {
  const operation = profileSaltQueue.then(async () => {
    const stored = await browser.storage.local.get([
      'profileEncryptionSalt', 'geminiApiKeyEncrypted', 'customPromptTemplatesEncrypted'
    ]);
    if (stored.profileEncryptionSalt !== undefined) {
      try {
        const salt = stored.profileEncryptionSalt;
        if (typeof salt !== 'string' || !/^[A-Za-z0-9+/]{22}==$/.test(salt) ||
            atob(salt).length !== 16 || btoa(atob(salt)) !== salt) throw new Error();
        return salt;
      } catch (error) {
        throw new Error('Invalid settings encryption salt');
      }
    }
    if (!allowCreate || stored.geminiApiKeyEncrypted !== undefined ||
        stored.customPromptTemplatesEncrypted !== undefined) {
      throw new Error('Missing settings encryption salt');
    }
    const salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
    await browser.storage.local.set({ profileEncryptionSalt: salt });
    return salt;
  });
  profileSaltQueue = operation.catch(() => {});
  return operation;
};

browser.storage.onChanged?.addListener?.((changes, areaName) => {
  if (areaName === 'local' &&
      (['cacheEnabled', 'cacheRetentionDays', 'geminiApiEndpoint',
        'excludeRecipients', 'excludeQuotedText', 'excludeSignature',
        'maskEmailAddresses', 'maskPhoneNumbers', 'previewBeforeSend',
        'customPrompt', 'customPromptTemplates', 'customPromptTemplatesEncrypted']
        .some(key => changes[key]) ||
       (changes.geminiCache && changes.geminiCache.newValue === undefined) ||
       (changes.lastCheckedHashes && changes.lastCheckedHashes.newValue === undefined))) {
    invalidateCacheWrites();
  }
});

var GeminiApi = {
  timeoutMs: 30000,
  errorIds: [
    'errorEndpointHttps', 'errorEndpointDomain', 'errorEndpointPort', 'errorEndpointCredentials',
    'errorEndpointQuery', 'errorEndpointPath', 'errorEndpointFormat', 'errorApiAuthentication',
    'errorApiRateLimit', 'errorApiModelUnavailable', 'errorApiServer', 'errorApiRequestFailed',
    'errorApiInvalidResponse', 'errorApiEmptyResponse', 'errorApiTimeout', 'errorApiNetwork'
  ],
  messageId(error) {
    return this.errorIds.includes(error?.message) ? error.message : 'errorApiRequestFailed';
  },
  validateEndpoint(endpoint) {
    try {
      if (typeof endpoint !== 'string' || /[\\\u0000-\u001f\u007f]/.test(endpoint)) {
        return { valid: false, error: 'errorEndpointFormat' };
      }
      const url = new URL(endpoint);
      if (url.protocol !== 'https:') return { valid: false, error: 'errorEndpointHttps' };
      if (url.hostname !== 'generativelanguage.googleapis.com') {
        return { valid: false, error: 'errorEndpointDomain' };
      }
      if (url.port && url.port !== '443') return { valid: false, error: 'errorEndpointPort' };
      const authority = endpoint.trim().match(/^https:\/\/([^/?#]*)/i);
      if (!authority) return { valid: false, error: 'errorEndpointFormat' };
      if (authority[1].includes('@') || url.username || url.password) {
        return { valid: false, error: 'errorEndpointCredentials' };
      }
      if (url.href.includes('?') || url.href.includes('#')) {
        return { valid: false, error: 'errorEndpointQuery' };
      }
      if (!/^\/v1\/models\/[A-Za-z0-9._-]+:generateContent$/.test(url.pathname)) {
        return { valid: false, error: 'errorEndpointPath' };
      }
      return { valid: true, url: url.href };
    } catch (error) {
      return { valid: false, error: 'errorEndpointFormat' };
    }
  },
  async request(endpoint, apiKey, prompt) {
    const validation = this.validateEndpoint(endpoint);
    if (!validation.valid) throw new Error(validation.error);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await fetch(validation.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(typeof prompt === 'string'
          ? { contents: [{ parts: [{ text: prompt }] }] }
          : prompt),
        signal: controller.signal,
        redirect: 'error',
        credentials: 'omit',
        cache: 'no-store'
      });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error('errorApiAuthentication');
        if (response.status === 429) throw new Error('errorApiRateLimit');
        if (response.status === 404) throw new Error('errorApiModelUnavailable');
        if (response.status >= 500) throw new Error('errorApiServer');
        if (response.status === 400) {
          let details;
          try {
            details = JSON.parse(await response.text())?.error?.details;
          } catch (error) {
            if (controller.signal.aborted) throw error;
          }
          if (Array.isArray(details) && details.some(detail =>
            detail?.reason === 'API_KEY_INVALID' || detail?.reason === 'API_KEY_EXPIRED'
          )) throw new Error('errorApiAuthentication');
        }
        throw new Error('errorApiRequestFailed');
      }
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch (error) {
        throw new Error('errorApiInvalidResponse');
      }
      if (!Array.isArray(data?.candidates)) throw new Error('errorApiInvalidResponse');
      if (data.candidates.length === 0) throw new Error('errorApiEmptyResponse');
      const parts = data.candidates[0]?.content?.parts;
      if (!Array.isArray(parts)) throw new Error('errorApiInvalidResponse');
      if (parts.some(part => !part || typeof part !== 'object' || Array.isArray(part) ||
        ('text' in part && typeof part.text !== 'string'))) throw new Error('errorApiInvalidResponse');
      const text = parts
        .map(part => part?.text)
        .filter(part => typeof part === 'string' && part.trim())
        .join('\n');
      if (!text) throw new Error('errorApiEmptyResponse');
      return text;
    } catch (error) {
      if (controller.signal.aborted) throw new Error('errorApiTimeout');
      if (this.errorIds.includes(error?.message)) throw new Error(error.message);
      throw new Error('errorApiNetwork');
    } finally {
      clearTimeout(timeout);
    }
  }
};

var modelMigration = (async () => {
  try {
    const settings = await browser.storage.local.get(['geminiApiEndpoint', 'geminiModelMigrationV1']);
    if (settings.geminiModelMigrationV1 === true) return true;
    const update = { geminiModelMigrationV1: true };
    if (settings.geminiApiEndpoint === GeminiModels.endpoint('gemini-2.5-flash')) {
      update.geminiApiEndpoint = GeminiModels.endpoint(GeminiModels.defaultId);
    }
    await browser.storage.local.set(update);
    return true;
  } catch (error) {
    console.error('Error migrating model settings');
    return false;
  }
})();

// Initialize the extension
browser.runtime.onInstalled.addListener(() => {
  console.log("Gemini Mail Review add-on installed");
});

// Handle compose action button click
browser.composeAction.onClicked.addListener((tab) => {
  console.log("Gemini Mail Review button clicked for tab:", tab.id);
  
  // Open popup.html in a new window with tab ID as query parameter
  // URL-encode the tab ID for safety, though browser-generated IDs are always numeric
  browser.windows.create({
    url: `popup.html?tabId=${encodeURIComponent(tab.id)}`,
    type: "popup",
    width: 1000,
    height: 700
  }).then((window) => {
    console.log("Review window opened:", window.id);
  }).catch((error) => {
    console.error("Error opening review window:", error);
  });
});
