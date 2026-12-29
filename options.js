// Options script for Gemini Mail Review add-on

// Initialize i18n
function localizeUI() {
  // Localize all elements with data-i18n attribute
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const messageId = element.getAttribute('data-i18n');
    const message = browser.i18n.getMessage(messageId);
    if (message) {
      element.textContent = message;
    }
  });
  
  // Localize placeholder attributes
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
    const messageId = element.getAttribute('data-i18n-placeholder');
    const message = browser.i18n.getMessage(messageId);
    if (message) {
      element.placeholder = message;
    }
  });
  
  // Localize title
  const titleElement = document.querySelector('title[data-i18n]');
  if (titleElement) {
    const messageId = titleElement.getAttribute('data-i18n');
    const message = browser.i18n.getMessage(messageId);
    if (message) {
      document.title = message;
    }
  }
}

const apiKeyInput = document.getElementById('api-key');
const apiEndpointInput = document.getElementById('api-endpoint');
const modelSelect = document.getElementById('gemini-model');
const customPromptName1Input = document.getElementById('custom-prompt-name-1');
const customPromptName2Input = document.getElementById('custom-prompt-name-2');
const customPromptName3Input = document.getElementById('custom-prompt-name-3');
const customPrompt1Input = document.getElementById('custom-prompt-1');
const customPrompt2Input = document.getElementById('custom-prompt-2');
const customPrompt3Input = document.getElementById('custom-prompt-3');
const cacheRetentionInput = document.getElementById('cache-retention-days');
const privacyCheckboxes = {
  excludeRecipients: document.getElementById('exclude-recipients'),
  excludeQuotedText: document.getElementById('exclude-quoted-text'),
  excludeSignature: document.getElementById('exclude-signature'),
  maskEmailAddresses: document.getElementById('mask-email-addresses'),
  maskPhoneNumbers: document.getElementById('mask-phone-numbers'),
  previewBeforeSend: document.getElementById('preview-before-send'),
  cacheEnabled: document.getElementById('cache-enabled')
};
const toggleButton = document.getElementById('toggle-visibility');
const saveButton = document.getElementById('save');
const testButton = document.getElementById('test');
const clearCacheButton = document.getElementById('clear-cache');
const statusDiv = document.getElementById('status');
let settingsLoaded = false;
let modelMigrationSucceeded = false;
let settingsLoadError = 'errorSettingsNotLoaded';
let geminiApi;

// Cache retention period constants
const DEFAULT_CACHE_RETENTION_DAYS = 7;
const MIN_CACHE_RETENTION_DAYS = 1;
const MAX_CACHE_RETENTION_DAYS = 365;
const DEFAULT_PRIVACY_SETTINGS = {
  excludeRecipients: true,
  excludeQuotedText: true,
  excludeSignature: true,
  maskEmailAddresses: false,
  maskPhoneNumbers: false,
  previewBeforeSend: true,
  cacheEnabled: true
};

// Sanitize custom prompt to prevent malicious content
function sanitizeCustomPrompt(prompt) {
  if (!prompt) return '';
  // Limit prompt length to reasonable size
  const maxLength = 5000;
  let sanitized = prompt.substring(0, maxLength).trim();
  
  // Remove potential system-level instruction injection patterns
  sanitized = sanitized.replace(/ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/gi, '[removed]');
  sanitized = sanitized.replace(/disregard\s+(all\s+)?(previous|above|prior)\s+instructions?/gi, '[removed]');
  sanitized = sanitized.replace(/forget\s+(all\s+)?(previous|above|prior)\s+instructions?/gi, '[removed]');
  
  return sanitized;
}

// Load saved settings
async function loadSettings() {
  settingsLoaded = false;
  modelMigrationSucceeded = false;
  settingsLoadError = 'errorSettingsNotLoaded';
  saveButton.disabled = true;
  testButton.disabled = true;
  try {
    const background = await browser.runtime.getBackgroundPage();
    if (!await background.modelMigration) {
      settingsLoadError = 'errorModelMigration';
      showStatus(browser.i18n.getMessage('errorModelMigration'), 'error');
      return;
    }
    modelMigrationSucceeded = true;
    geminiApi = background.GeminiApi;
    const models = background.GeminiModels;
    models.ids.forEach(id => {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = id;
      modelSelect.appendChild(option);
    });
    const customOption = document.createElement('option');
    customOption.value = '';
    customOption.textContent = browser.i18n.getMessage('modelCustom');
    modelSelect.appendChild(customOption);
    const syncModel = () => {
      modelSelect.value = models.ids.find(id => models.endpoint(id) === apiEndpointInput.value.trim()) || '';
    };
    modelSelect.addEventListener('change', () => {
      apiEndpointInput.value = modelSelect.value ? models.endpoint(modelSelect.value) : '';
    });
    apiEndpointInput.addEventListener('input', syncModel);
    const { 
      geminiApiKey, 
      geminiApiKeyEncrypted,
      geminiApiEndpoint, 
      customPrompt, // Legacy single prompt for migration
      customPromptTemplates,
      customPromptTemplatesEncrypted,
      cacheRetentionDays,
      ...privacySettings
    } = await browser.storage.local.get([
      'geminiApiKey',
      'geminiApiKeyEncrypted',
      'geminiApiEndpoint', 
      'customPrompt',
      'customPromptTemplates',
      'customPromptTemplatesEncrypted',
      'cacheRetentionDays',
      ...Object.keys(DEFAULT_PRIVACY_SETTINGS)
    ]);
    
    // Try to load encrypted API key first
    let apiKey = null;
    if (geminiApiKeyEncrypted !== undefined) {
      try {
        apiKey = await window.CryptoUtils.decryptSettings(geminiApiKeyEncrypted);
        apiKeyInput.value = apiKey;
      } catch (error) {
        settingsLoadError = 'errorEncryptedSettings';
        showStatus(browser.i18n.getMessage(settingsLoadError), 'error');
        return;
      }
    } else if (geminiApiKey) {
      // Legacy unencrypted API key
      apiKey = geminiApiKey;
      apiKeyInput.value = apiKey;
    }
    
    // Set API endpoint to saved value or default
    apiEndpointInput.value = geminiApiEndpoint === undefined
      ? models.endpoint(models.defaultId) : String(geminiApiEndpoint ?? '');
    syncModel();
    
    // Try to load encrypted custom prompt templates first
    let templates = null;
    if (customPromptTemplatesEncrypted !== undefined) {
      try {
        templates = await window.CryptoUtils.decryptSettings(customPromptTemplatesEncrypted);
      } catch (error) {
        console.error('Error decrypting custom prompt templates');
        settingsLoadError = 'errorEncryptedSettings';
        showStatus(browser.i18n.getMessage(settingsLoadError), 'error');
        return;
      }
    } else {
      templates = customPromptTemplates;
    }
    
    // Load custom prompt templates
    if (templates) {
      // Load from new format
      if (templates.template1) {
        customPromptName1Input.value = templates.template1.name || '';
        customPrompt1Input.value = templates.template1.content || '';
      }
      if (templates.template2) {
        customPromptName2Input.value = templates.template2.name || '';
        customPrompt2Input.value = templates.template2.content || '';
      }
      if (templates.template3) {
        customPromptName3Input.value = templates.template3.name || '';
        customPrompt3Input.value = templates.template3.content || '';
      }
    } else if (customPrompt) {
      // Migrate from legacy single prompt to template 1
      customPrompt1Input.value = customPrompt;
    }
    
    // Set cache retention days to saved value or default
    cacheRetentionInput.value = cacheRetentionDays ?? DEFAULT_CACHE_RETENTION_DAYS;
    for (const [key, checkbox] of Object.entries(privacyCheckboxes)) {
      checkbox.checked = typeof privacySettings[key] === 'boolean'
        ? privacySettings[key] : DEFAULT_PRIVACY_SETTINGS[key];
    }
    settingsLoaded = true;
    saveButton.disabled = false;
    testButton.disabled = false;
  } catch (error) {
    console.error('Error loading settings');
    saveButton.disabled = true;
    testButton.disabled = true;
  }
}

function settingsReady() {
  if (settingsLoaded && modelMigrationSucceeded) return true;
  showStatus(browser.i18n.getMessage(settingsLoadError), 'error');
  return false;
}

// Save settings
async function saveSettings() {
  if (!settingsReady()) return;
  const apiKey = apiKeyInput.value.trim();
  const apiEndpoint = apiEndpointInput.value.trim();
  const cacheRetentionDays = parseInt(cacheRetentionInput.value, 10);
  const updatedPrivacySettings = Object.fromEntries(
    Object.entries(privacyCheckboxes).map(([key, checkbox]) => [key, checkbox.checked])
  );
  
  // Get custom prompt templates
  const customPromptTemplates = {
    template1: {
      name: customPromptName1Input.value.trim().substring(0, 100), // Limit name length
      content: sanitizeCustomPrompt(customPrompt1Input.value)
    },
    template2: {
      name: customPromptName2Input.value.trim().substring(0, 100),
      content: sanitizeCustomPrompt(customPrompt2Input.value)
    },
    template3: {
      name: customPromptName3Input.value.trim().substring(0, 100),
      content: sanitizeCustomPrompt(customPrompt3Input.value)
    }
  };
  
  if (!apiKey) {
    showStatus(browser.i18n.getMessage('errorApiKeyRequired'), 'error');
    return;
  }
  
  if (!apiEndpoint) {
    showStatus(browser.i18n.getMessage('errorEndpointRequired'), 'error');
    return;
  }
  
  // Validate API endpoint for security
  const endpointValidation = geminiApi.validateEndpoint(apiEndpoint);
  if (!endpointValidation.valid) {
    showStatus(browser.i18n.getMessage(endpointValidation.error), 'error');
    return;
  }
  
  // Validate cache retention days
  if (isNaN(cacheRetentionDays) || cacheRetentionDays < MIN_CACHE_RETENTION_DAYS || cacheRetentionDays > MAX_CACHE_RETENTION_DAYS) {
    showStatus(browser.i18n.getMessage('errorCacheRetentionInvalid'), 'error');
    return;
  }
  
  try {
    const background = await browser.runtime.getBackgroundPage();
    await background.withSettingsMutation(async () => {
      const current = await browser.storage.local.get([
        'geminiApiKeyEncrypted', 'customPromptTemplatesEncrypted'
      ]);
      for (const field of ['geminiApiKeyEncrypted', 'customPromptTemplatesEncrypted']) {
        if (current[field] !== undefined) {
          await window.CryptoUtils.decryptSettings(current[field]);
        }
      }
      const encryptedApiKey = await window.CryptoUtils.encryptSettings(apiKey);
      const encryptedCustomPromptTemplates = await window.CryptoUtils.encryptSettings(customPromptTemplates);
      background.invalidateCacheWrites();
      await background.withCacheMutation(async () => {
        await browser.storage.local.set({
          geminiApiKeyEncrypted: encryptedApiKey,
          geminiApiEndpoint: apiEndpoint,
          customPromptTemplatesEncrypted: encryptedCustomPromptTemplates,
          cacheRetentionDays: cacheRetentionDays,
          ...updatedPrivacySettings
        });
        background.invalidateCacheWrites();
        if (!updatedPrivacySettings.cacheEnabled) {
          await browser.storage.local.remove(['geminiCache', 'lastCheckedHashes']);
        }
      });
      const saved = await browser.storage.local.get([
        'geminiApiKeyEncrypted', 'customPromptTemplatesEncrypted'
      ]);
      if (saved.geminiApiKeyEncrypted !== encryptedApiKey ||
          saved.customPromptTemplatesEncrypted !== encryptedCustomPromptTemplates) {
        throw new Error('Encrypted settings were not saved');
      }
      await browser.storage.local.remove(['geminiApiKey', 'customPrompt', 'customPromptTemplates']);
    });
    
    showStatus(browser.i18n.getMessage('successSaved'), 'success');
  } catch (error) {
    showStatus(browser.i18n.getMessage('errorSaving'), 'error');
  }
}

// Test API connection
async function testConnection() {
  if (!settingsReady()) return;
  const apiKey = apiKeyInput.value.trim();
  const apiEndpoint = apiEndpointInput.value.trim();
  
  if (!apiKey) {
    showStatus(browser.i18n.getMessage('errorTestApiKeyFirst'), 'error');
    return;
  }
  
  if (!apiEndpoint) {
    showStatus(browser.i18n.getMessage('errorTestEndpointFirst'), 'error');
    return;
  }
  
  // Validate API endpoint for security
  const endpointValidation = geminiApi.validateEndpoint(apiEndpoint);
  if (!endpointValidation.valid) {
    showStatus(browser.i18n.getMessage(endpointValidation.error), 'error');
    return;
  }
  
  // Basic API key format validation (Google API keys are typically 39 characters)
  if (apiKey.length < 20) {
    showStatus(browser.i18n.getMessage('errorApiKeyTooShort'), 'error');
    return;
  }
  
  testButton.disabled = true;
  testButton.textContent = browser.i18n.getMessage('testingButton');
  
  try {
    await geminiApi.request(apiEndpoint, apiKey, 'Reply with OK.');
    showStatus(browser.i18n.getMessage('successTestConnection'), 'success');
  } catch (error) {
    showStatus(browser.i18n.getMessage(geminiApi.messageId(error)), 'error');
  } finally {
    testButton.disabled = false;
    testButton.textContent = browser.i18n.getMessage('testButton');
  }
}

// Toggle password visibility
function toggleVisibility() {
  if (apiKeyInput.type === 'password') {
    apiKeyInput.type = 'text';
    toggleButton.textContent = browser.i18n.getMessage('hideButton');
  } else {
    apiKeyInput.type = 'password';
    toggleButton.textContent = browser.i18n.getMessage('showButton');
  }
}

// Clear all cached data for security/privacy
async function clearCache() {
  if (!confirm(browser.i18n.getMessage('confirmClearCache'))) {
    return;
  }
  
  try {
    const background = await browser.runtime.getBackgroundPage();
    background.invalidateCacheWrites();
    await background.withCacheMutation(() =>
      browser.storage.local.remove(['geminiCache', 'lastCheckedHashes'])
    );
    showStatus(browser.i18n.getMessage('successCacheCleared'), 'success');
  } catch (error) {
    console.error('Error clearing cache');
    showStatus(browser.i18n.getMessage('errorClearingCache'), 'error');
  }
}

// Show status message
function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;
  
  if (type === 'success') {
    setTimeout(() => {
      statusDiv.className = 'status';
    }, 3000);
  }
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  localizeUI();
  loadSettings();
  
  // Tab switching functionality
  const tabButtons = document.querySelectorAll('.tab-button');
  const tabContents = document.querySelectorAll('.tab-content');
  
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTab = button.getAttribute('data-tab');
      
      // Remove active class from all buttons and contents
      tabButtons.forEach(btn => btn.classList.remove('active'));
      tabContents.forEach(content => content.classList.remove('active'));
      
      // Add active class to clicked button and corresponding content
      button.classList.add('active');
      const tabContent = document.getElementById(targetTab);
      if (tabContent) {
        tabContent.classList.add('active');
      }
    });
  });
});
saveButton.addEventListener('click', saveSettings);
testButton.addEventListener('click', testConnection);
toggleButton.addEventListener('click', toggleVisibility);
clearCacheButton.addEventListener('click', clearCache);

// Save on Enter key
apiKeyInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    saveSettings();
  }
});
