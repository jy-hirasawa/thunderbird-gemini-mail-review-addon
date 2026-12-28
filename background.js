// Background script for Gemini Mail Review add-on
console.log("Gemini Mail Review add-on loaded");

var GeminiModels = {
  ids: ['gemini-3.5-flash-lite', 'gemini-2.5-flash'],
  defaultId: 'gemini-3.5-flash-lite',
  endpoint(id) {
    return `https://generativelanguage.googleapis.com/v1/models/${id}:generateContent`;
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
