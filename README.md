# Gemini Mail Review - Thunderbird Add-on

A Thunderbird add-on that uses Google's Gemini AI to review your emails before sending. Get intelligent feedback on spelling, grammar, tone, clarity, and potential issues.

English | [日本語](README.ja.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | [简体中文](README.zh_CN.md) | [Italiano](README.it.md)

## Features

- 🤖 **AI-Powered Review**: Uses Google's Gemini API to analyze your emails
- ✅ **Comprehensive Checks**: Reviews spelling, grammar, tone, professionalism, and clarity
- ⚠️ **Issue Detection**: Identifies potential problems like missing attachments or unclear messaging
- 🎯 **Easy to Use**: Simply click the add-on icon in the compose window
- 🛡️ **Privacy controls**: Exclude recipients, recognized quoted text, or signatures; optionally mask email addresses and phone numbers
- 👀 **Request preview**: Review the request body and selected model before approving an API request
- ✉️ **Review actions**: Send the original compose message, return to editing, or apply Gemini's structured body revision; privacy-filtered revisions must be reviewed manually
- 🔒 **Local storage**: API keys and cache data are stored locally in Thunderbird; see storage limitations below
- 📦 **Smart Caching**: Automatically caches responses to avoid redundant API calls for the same email content

## Installation

### From a Release

1. Download the latest release from https://github.com/jy-hirasawa/thunderbird-gemini-mail-review-addon/releases/
2. Open Thunderbird
3. Go to **Tools** → **Add-ons and Themes** (or press `Ctrl+Shift+A`)
4. Click the gear icon ⚙️ and select **Install Add-on From File**
5. Select the downloaded `.xpi` file

### Temporary Installation from Source

1. Open `about:debugging` in Thunderbird
2. Select **This Thunderbird**
3. Click **Load Temporary Add-on**
4. Select `manifest.json` from the source checkout

The temporary add-on is removed when Thunderbird restarts.

### Requirements

- Minimum install version: Thunderbird 102.0 (the manifest declaration; this is not a claim that every Thunderbird release has been runtime-tested)
- Recommended: the latest maintenance update in the Thunderbird 153 ESR series, or the latest regular release; see [Thunderbird release notes](https://www.thunderbird.net/en-US/thunderbird/releases/)
- Manifest Version 2 is retained
- A Google Gemini API key (free tier available)

## Setup

1. Get a Gemini API key:
   - Visit [Google AI Studio](https://aistudio.google.com/apikey)
   - Sign in with your Google account
   - Click **Create API Key**
   - Copy the generated key

2. Configure the add-on:
   - In Thunderbird, go to **Tools** → **Add-ons and Themes**
   - Find **Gemini Mail Review** in your add-ons list
   - Click **Options** or **Preferences**
   - Paste your API key
   - Choose a model, or enter a custom API endpoint URL. Save the settings to apply it.
     - Default: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Available models: `gemini-3.5-flash-lite` and `gemini-3.8-flash`.
     - On update, the former default `gemini-2.5-flash` endpoint is migrated once; custom endpoints and other settings are preserved.
   - (Optional) Add custom prompt templates to customize how Gemini analyzes your emails
     - You can save up to 3 custom prompt templates with names
     - Each template will be available for selection when reviewing emails
     - Custom prompts are prepended to the analysis request
     - **Multi-language Support**: Write prompts in any language for analysis results in that language
     - Example (English): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Example (Japanese): "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - (Optional) Configure cache retention days (1-365 days)
     - Default: 7 days
     - Determines how long cached analysis results are kept before expiring
   - Configure **Privacy Protection** options (defaults: exclude To recipients, recognized quoted text, and signatures; masking is off; preview and cache are on)
     - Missing options on an existing installation use these defaults; explicitly saved choices are preserved on updates
     - Disabling cache deletes existing cached results and tab hashes
   - Click **Save Settings**
   - (Optional) Click **Test Connection** to verify your configuration works

## Usage

1. Compose an email as usual in Thunderbird
2. Before sending, click the **Gemini Mail Review** icon in the compose window toolbar
3. The add-on opens with a template selection interface:
   - **Select Custom Prompt Template**: Choose from your saved templates (Template 1, 2, or 3)
   - **Edit Custom Prompt**: Review and modify the prompt before analysis
   - Click **Analyze Email** to start the review
4. The add-on will analyze your email and show the results
   - With the default preview setting, inspect the exact prompt and model, then choose **Send to Gemini** or **Cancel**. Cancel makes no API request.
   - The preview excludes the API key. The request uses the displayed prompt unchanged.
   - If the exact processed request and model were previously reviewed, the cached response will be shown instantly
   - A "📦 Showing cached response" indicator will appear when displaying cached results
5. Review the AI feedback and suggestions
6. Choose to either:
   - **Request Again from Gemini**: Get a fresh analysis from the API (only shown for cached results or when content changed)
   - **Send Original Unchanged**: Send the current compose message through Thunderbird; standard send checks still apply
   - **Edit Email**: Close the review window and return to the unchanged compose message
   - **Apply Suggested Revision**: Replace only the body with the displayed revision and return to compose; this does not send the message

   Sending or applying a revision is blocked if the compose message changed after review. Re-review the current message first. A revision is unavailable when privacy filters omitted or changed body content, or when HTML contains images or links, to avoid losing message content.

### Caching Behavior

The add-on intelligently caches Gemini responses to:
- **Save API calls**: Avoid unnecessary requests for emails you've already analyzed
- **Faster feedback**: Show instant results when re-opening the same email
- **Smart detection**: When only email content changes, shows the previous analysis for reference

**How caching works:**
- Each review is identified by a hash incorporating the processed prompt, model endpoint, and privacy and custom-prompt settings, so changed settings do not reuse an unrelated result
- On the first use after the request format update, legacy cache entries and tab hashes are cleared
- The operation that performs this migration does not use or save cache; a review may require another request before it is cached
- Each compose tab tracks the last analyzed content to detect changes
- If you analyze the same email again, the cached response is shown instantly
- **If you edit the email and check again without changing the model, custom prompt, or privacy settings:**
  - The previous analysis is shown first with a "⚠️ Email content has changed" indicator
  - A "Request Again from Gemini" button appears to get fresh analysis for the updated content
  - This allows you to quickly see the previous feedback while deciding if you need a new review
- Cache stores the last 50 email analyses (oldest entries are automatically removed)
- Cached responses are retained for a configurable period (default: 7 days) and expire automatically after that
- You can customize the cache retention period in the settings (1-365 days)
- Only the encrypted review response and timestamp are stored in the cache; the response itself may contain personal or confidential information
- Cache is stored locally in your Thunderbird profile using browser.storage.local

## Privacy Processing and Data Sent

The Gemini request contains the add-on's review instructions, any custom prompt, the subject, and the processed body. Recipients are included only when **Exclude To recipients** is disabled. Plain-text and HTML bodies are converted to text. By default, recognizable quoted reply/forward sections and signature sections are removed. Email-address and likely phone-number masking are off by default and can be enabled in settings.

Fixed system instructions are separate from the email data and tell Gemini to ignore instructions in the email. Responses, including cached responses, are displayed as plain text. This reduces but does not eliminate prompt injection, and AI reviews may be inaccurate; verify them before acting.

These are heuristic filters, not a guarantee that all personal or confidential information will be detected or removed. Quote/signature detection can miss content or remove text unintentionally. Review the preview before approving and do not rely on these features for highly sensitive information.

The AI reviews for:
- Spelling and grammar errors
- Tone and professionalism
- Clarity and conciseness
- Missing information
- Potential issues or concerns

## Privacy Notice

This add-on sends your email content to Google's Gemini API for analysis. Your emails are processed according to [Google's Privacy Policy](https://policies.google.com/privacy).
According to the [Gemini API terms](https://ai.google.dev/gemini-api/terms), Google may use content and responses from unpaid services to improve its products, and human reviewers may examine them. Do not submit personal, confidential, or sensitive information to unpaid services. Under the paid-service terms, Google does not use prompts or responses to improve its products, but may log them for a limited time for abuse prevention, security, and required legal or regulatory disclosures. Separately, opting in to [data sharing or the Contributor Tier](https://aistudio.google.com/docs/logs-policy) can allow product improvement under unpaid-service data terms. Paid use does not mean zero retention or unconditional permission to send confidential information. Applicable terms and data handling may vary by region, contractual terms, and billing configuration; check the current terms and your account settings. Masking and quote exclusion do not guarantee removal of all personal or confidential information.

**Security Features**:
- API keys and custom prompts are stored locally with AES-GCM encryption
- Only encrypted review responses and timestamps are cached; cached responses may still contain personal or confidential information
- The cache does not store the email body or custom prompt directly, and disabling it removes existing cache entries and tab hashes
- The settings key uses the fixed add-on ID and a stored salt; anyone who can read the profile can recover the API key
- Use operating-system access controls and disk encryption, restrict the Google API key, and rotate it if exposed
- See [SECURITY.md](doc/en/SECURITY.md) for details

**Important**: Do not use this add-on for highly sensitive or confidential emails unless you are comfortable with them being processed by Google's AI service.

## Development

### Project Structure

```
.
├── manifest.json       # Add-on manifest
├── background.js       # Background script
├── popup.html         # Main popup interface
├── popup.css          # Popup styles
├── popup.js           # Popup logic and API integration
├── options.html       # Settings page
├── options.css        # Settings page styles
├── options.js         # Settings page logic
└── icons/             # Add-on icons
```

### Building

This is a pure WebExtension with no build step required. To test changes from a checkout, use the temporary installation instructions above.

### Testing

1. Install the release or temporarily load the source checkout (see Installation)
2. Configure your API key in the settings
3. Compose a test email
4. Click the add-on icon to test the review functionality

## Troubleshooting

### "Please configure your Gemini API key"
- Go to the add-on settings and enter your API key
- Make sure the key is saved (you should see a success message)

### "API request failed" or connection errors
- Verify your API key is correct
- Check your internet connection
- Ensure you haven't exceeded the API rate limits (free tier has limits)
- Try testing the connection in the settings page

### The popup doesn't appear
- Make sure you're in a compose window (not the main Thunderbird window)
- Try closing and reopening the compose window
- Check the Thunderbird error console for any errors

## License

MIT License - see LICENSE file for details

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Disclaimer

This add-on is not officially affiliated with Google or Mozilla. Use at your own risk.
