// Background script for Gemini Mail Review add-on
console.log("Gemini Mail Review add-on loaded");

var GeminiModels = {
  ids: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'],
  defaultId: 'gemini-3.5-flash-lite',
  endpoint(id) {
    return `https://generativelanguage.googleapis.com/v1/models/${id}:generateContent`;
  }
};

var GeminiApi = {
  timeoutMs: 30000,
  validateEndpoint(endpoint) {
    try {
      const url = new URL(endpoint);
      if (url.protocol !== 'https:') return { valid: false, error: 'errorEndpointHttps' };
      if (url.hostname !== 'generativelanguage.googleapis.com') {
        return { valid: false, error: 'errorEndpointDomain' };
      }
      if (url.port && url.port !== '443') return { valid: false, error: 'errorEndpointPort' };
      const authorityStart = url.protocol.length + 2;
      const authorityEnd = url.href.search(/[/?#]/, authorityStart);
      const authority = url.href.slice(authorityStart, authorityEnd === -1 ? undefined : authorityEnd);
      if (authority.includes('@') || url.username || url.password) {
        return { valid: false, error: 'errorEndpointCredentials' };
      }
      if (url.href.includes('?') || url.href.includes('#')) {
        return { valid: false, error: 'errorEndpointQuery' };
      }
      if (!/^\/v1\/models\/[A-Za-z0-9._-]+:generateContent$/.test(url.pathname)) {
        return { valid: false, error: 'errorEndpointPath' };
      }
      return { valid: true };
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
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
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
        throw new Error('errorApiRequestFailed');
      }
      let data;
      try {
        data = JSON.parse(await response.text());
      } catch (error) {
        throw new Error('errorApiInvalidResponse');
      }
      const text = data?.candidates?.[0]?.content?.parts
        ?.map(part => part?.text)
        .filter(part => typeof part === 'string' && part.trim())
        .join('\n');
      if (!text) throw new Error('errorApiEmptyResponse');
      return text;
    } catch (error) {
      if (error.message && /^errorApi/.test(error.message)) throw error;
      if (controller.signal.aborted) throw new Error('errorApiTimeout');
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
    console.error('Error migrating model settings:', error);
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
