# Usage Guide

English | [日本語](USAGE.ja.md) | [Deutsch](USAGE.de.md) | [Français](USAGE.fr.md) | [简体中文](USAGE.zh_CN.md) | [Italiano](USAGE.it.md)

API requests accept only `https://generativelanguage.googleapis.com/v1/models/{model}:generateContent` on port 443, without user information, query, fragment, or redirects. Connection tests send a generic prompt, not email. Requests time out after 30 seconds; errors are shown without server details and you can retry without closing the review. Existing disallowed endpoints remain saved but are rejected. API keys are masked in settings and stored locally; anyone who can read the profile can recover them. Restrict and rotate exposed keys. See [security details](doc/en/SECURITY.md).

## Quick Start

1. **Install the Add-on**
   - Install the add-on in Thunderbird (see README.md for installation instructions)

2. **Configure Your API Key and Endpoint**
   - Go to **Tools** → **Add-ons and Themes**
   - Find **Gemini Mail Review** and click **Preferences**
   - Enter your Gemini API key
   - Choose a model from the list, or enter a custom API endpoint URL, then save the settings.
     - Default: `https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent`
     - Available models: `gemini-3.5-flash-lite` and `gemini-3.8-flash`.
     - For another model, use an available model ID from Google's [Gemini API model catalog](https://ai.google.dev/gemini-api/docs/models).
     - The old default `gemini-2.5-flash` endpoint is migrated once on update; custom endpoints and other settings are preserved.
     - If migration fails, restart Thunderbird to retry before saving settings.
   - (Optional) Add custom prompt templates to customize how Gemini analyzes your emails
     - You can save up to 3 custom prompt templates with names
     - Each template can have a descriptive name and custom instructions
     - **Multi-language Support**: Write your custom prompt in any language, and Gemini will respond in that same language
       - English prompt → English analysis results
       - Japanese prompt (日本語) → Japanese analysis results (日本語)
       - Spanish prompt (Español) → Spanish analysis results (Español)
       - This works for any language supported by Gemini
     - Example for business email checking (English): "Review this email for business communication. Check if the language is polite, appropriate for clients, and sufficiently formal. Flag any inappropriate, unnatural, or misleading expressions."
     - Example for business email checking (Japanese): "以下のメール本文が、取引先・顧客など会社宛てのメールとして、敬語や言い回しが適切か、失礼・不自然・誤解を招く表現がないか、ビジネスメールとして十分にフォーマルかを確認してください。問題点があれば、理由とあわせて修正案を提示してください。"
   - Click **Test Connection** to verify your configuration
   - Click **Save Settings**
   - In **Privacy Protection**, the defaults exclude the To field, recognized quoted text, and recognized signatures; email/phone masking is off, and request preview and caching are on.
     - Missing settings on existing installations use these defaults. Saving settings preserves the values you choose.
     - Disabling **Save review results in cache** deletes existing results and tab hashes.

   ![Settings Page](doc/images/settings-page.png)
   *Settings page showing API key configuration, custom prompts, and other options*

3. **Compose an Email**
   - Create a new email or reply to an existing one
   - Write your email as usual

4. **Review Before Sending**
   - Before clicking Send, click the **Gemini Mail Review** icon in the compose toolbar
   
   ![Compose Window with Icon](doc/images/compose-window-icon.png)
   *The Gemini Mail Review icon in the Thunderbird compose window toolbar*
   
   - The popup opens with template selection:
     - Select a custom prompt template from the dropdown (if you configured any)
     - Review and edit the custom prompt if needed
     - Click **Analyze Email** to start the analysis
   
   ![Template Selection](doc/images/popup-template-selection.png)
   *Popup showing template selection and custom prompt editor*
   
   - With the default preview enabled, inspect the exact processed prompt and model. Choose **Send to Gemini** to approve the request or **Cancel** to make no API request. The API key is never shown in the preview.
   - Wait for the AI analysis (typically 2-5 seconds)
   
   ![Analyzing](doc/images/popup-analyzing.png)
   *Analysis in progress*
   
   - Review the feedback
   
   ![Analysis Results](doc/images/popup-results.png)
   *AI feedback and suggestions displayed*

5. **Act on Feedback**
   - **Send Original Unchanged**: Send the current compose message through Thunderbird; standard send checks still apply
   - **Edit Email**: Close the review window and return to the unchanged compose message
   - **Apply Suggested Revision**: Replace only the body with the displayed revision and return to compose; this does not send the message

If the compose message changes after review, sending and applying are blocked until you review the current message again. Applying is also disabled when privacy filters omitted or changed body content or when HTML contains images or links, to avoid losing message content. Gemini responses are treated as untrusted text; HTML revisions are escaped and never executed.

## Understanding Cached Results

When you analyze the same email multiple times, the add-on uses smart caching to save API calls and provide instant feedback.

### Cached Response
When you review an email you've already analyzed, you'll see a cached response indicator:

![Cached Result](doc/images/popup-cached-result.png)
*Cached analysis result showing instantly with "📦 Showing cached response" indicator*

### Content Changed Warning
If you edit your email after analyzing it without changing the model, custom prompt, or privacy settings, the next review can show the previous analysis with a warning:

![Content Changed](doc/images/popup-content-changed.png)
*Previous analysis displayed with "⚠️ Email content has changed" warning and option to request fresh analysis*

This allows you to:
- Quickly see your previous feedback
- Decide if you need a new analysis for your changes
- Click "Request Again from Gemini" if you want fresh analysis of the updated content

## Privacy Processing and Preview

The request contains the add-on's review instructions, the selected custom prompt, the subject, and the processed body. The To field is omitted by default. Plain-text and HTML bodies are converted to text; recognizable quoted reply/forward sections and signature sections are removed by default. Email-address and likely phone-number masking are optional and off by default.

The preview displays the selected model and the request body, including separate system instructions and processed review data. Approval sends that body unchanged; cancellation sends nothing. A request already in progress is based on the snapshot shown in the preview.

These filters use conservative heuristics and can miss personal or confidential information or remove text unintentionally. They are not a guarantee of anonymization. Review the preview and do not rely on these features for highly sensitive content.

When caching is enabled (default), only the encrypted Gemini response and timestamp are stored, not the original email body or custom prompt. A response can itself contain personal or confidential information. Disabling caching removes existing cache data and tab hashes; turning it on later starts with an empty cache. You can also use **Clear All Cached Data** in Settings. Cache entries expire according to the configured retention period.

The first cache use after this update clears legacy cache entries and tab hashes once because the previous cache keys used a different request format. The operation performing migration does not use or save cache, so a review may need another request before it is cached.

## Example Use Cases

### Checking for Grammar Errors
**Scenario**: You're not sure if your email has any typos or grammar mistakes.

**Action**: Click the Gemini Mail Review button. The AI will identify spelling and grammar errors and suggest corrections.

### Verifying Professional Tone
**Scenario**: You're sending an important business email and want to ensure it sounds professional.

**Action**: Use the review feature to get feedback on tone and professionalism. The AI will tell you if the tone is appropriate or if adjustments are needed.

### Catching Missing Attachments
**Scenario**: You mentioned "see attached" in your email but forgot to attach the file.

**Action**: The AI can detect when you reference attachments and alert you if none are attached (note: this requires the email content to mention attachments).

### Clarity Check
**Scenario**: You wrote a complex email and want to ensure it's clear.

**Action**: The review will identify unclear sections and suggest ways to improve clarity and conciseness.

### Multi-language Email Review
**Scenario**: You write emails in languages other than English and want analysis in your native language.

**Action**: Create a custom prompt template in your preferred language. The AI will analyze your email and provide feedback in that same language. For example:
- Write your custom prompt in Japanese → Get analysis results in Japanese
- Write your custom prompt in Spanish → Get analysis results in Spanish
- Write your custom prompt in French → Get analysis results in French

**Example Custom Prompts by Language**:

**Japanese (日本語)**:
```
このメールを分析して、以下の点を確認してください：
- 文法とスペルミス
- 敬語の適切な使用
- ビジネスメールとしての適切さ
- 言い回しの自然さ
問題点があれば、理由と修正案を日本語で提示してください。
```

**Spanish (Español)**:
```
Analiza este correo electrónico y verifica:
- Gramática y ortografía
- Tono profesional
- Claridad del mensaje
- Posibles problemas
Proporciona comentarios y sugerencias en español.
```

**French (Français)**:
```
Analysez cet e-mail et vérifiez:
- La grammaire et l'orthographe
- Le ton professionnel
- La clarté du message
- Les problèmes potentiels
Fournissez des commentaires et des suggestions en français.
```

## Understanding Review Results

The AI analysis typically includes:

- **✓ Positive Feedback**: What's working well in your email
- **⚠️ Warnings**: Things that might be concerning but not necessarily errors
- **❌ Issues**: Problems that should be addressed before sending
- **💡 Suggestions**: Specific recommendations for improvement

## Tips for Best Results

1. **Write First, Review Later**: Complete your email before running the review for more comprehensive feedback
2. **Use Descriptive Subjects**: Include a subject line for better context analysis
3. **Review Regularly**: Make it a habit to review important emails before sending
4. **Don't Over-Rely**: Use the AI as a helpful assistant, not a replacement for your judgment
5. **Privacy Awareness**: Remember that your email is sent to Google's API for analysis

## Troubleshooting

### No Analysis Results
- Check your internet connection
- Verify your API key is configured correctly
- Ensure you haven't exceeded API rate limits

### Slow Response
- Large emails take longer to analyze
- API response times can vary based on server load
- Consider reviewing sections separately for very long emails

### Inaccurate Suggestions
- The AI is helpful but not perfect
- Use your judgment when evaluating suggestions
- Context matters - you know your recipient better than the AI

### API Key Issues
- Ensure your API key is valid and active
- Check that you haven't exceeded your quota
- Generate a new key if the old one isn't working

## Privacy and Security

- **What's Sent**: The approved request contains the system instructions, subject, and processed email body, plus any selected custom prompt. The To field is excluded by default and is sent only if **Exclude To recipients** is disabled.
- **What's Not Sent in the request body**: Attachments and the API key. The key is sent separately in the HTTPS request header.
- **Data Storage**: The API key and cache are stored in the Thunderbird profile; profile access remains a risk.
- **Data Transmission**: Requests are sent over HTTPS to Google's Gemini API.
- **Data Handling**: Under the [Gemini API terms](https://ai.google.dev/gemini-api/terms), Google may use unpaid-service inputs and responses to improve its products, and human reviewers may examine them. Do not send personal, confidential, or sensitive information to unpaid services. Under the paid-service terms, Google does not use prompts or responses for product improvement, but may log them for a limited time for abuse prevention, security, and legally required disclosures. Opting in separately to [data sharing or the Contributor Tier](https://aistudio.google.com/docs/logs-policy) can permit product improvement under unpaid-service data terms. Paid use does not mean zero retention or unconditional permission to send confidential information. Terms and data handling can vary by region, contract, and billing configuration; check the current terms and your account settings. Masking and quote exclusion do not guarantee complete removal of personal or confidential information.

## API Usage and Limits

Rate limits vary by model and account tier and can change. Check Google's current [Gemini API rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) and your account's quota details if a request is rate-limited.

## Best Practices

1. **Pre-flight Check**: Always review before sending important emails
2. **Multiple Reviews**: If you make significant changes after a review, review again
3. **Learn from Feedback**: Pay attention to common issues the AI identifies in your writing
4. **Combine with Proofreading**: Use the AI review alongside your own proofreading
5. **Context Awareness**: Add context in your email if needed for better analysis

## Feature Requests and Feedback

If you have suggestions or find issues, please report them on the project's GitHub repository.
