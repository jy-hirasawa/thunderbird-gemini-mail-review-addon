# Security Policy

English | [日本語](../ja/SECURITY.md) | [Deutsch](../de/SECURITY.md) | [Français](../fr/SECURITY.md) | [简体中文](../zh_CN/SECURITY.md) | [Italiano](../it/SECURITY.md)

## Data Storage and Privacy

This add-on stores the following data locally in Thunderbird's browser.storage.local:

### Stored Data

1. **API Key** (`geminiApiKeyEncrypted`)
   - Your Google Gemini API key
   - Wrapped using AES-GCM with a key derived from public material and a stored salt; this is not a secret store
   - The key is derived using PBKDF2 with 100,000 iterations
   - Encryption key is based on the browser runtime ID and a random salt
   - Never transmitted to any server except Google's Gemini API
   - Legacy unencrypted keys are automatically migrated on next save

2. **API Endpoint** (`geminiApiEndpoint`)
   - The Gemini API endpoint URL
   - Stored in plain text (not sensitive)
   - Validated against the exact Gemini host and endpoint path
   - Protected against SSRF attacks
   - The manifest grants cross-origin access only to `https://generativelanguage.googleapis.com/*` so the add-on can call the Gemini API

3. **Custom Prompt Templates** (`customPromptTemplatesEncrypted`)
   - Up to 3 custom prompt templates with names and content
   - Wrapped using the same settings key as the API key
   - Same encryption key as API key
   - Filtered for some known prompt injection patterns; this does not prevent all attacks
   - Limited to 100 characters for names and 5000 characters for content
   - Legacy unencrypted templates are automatically migrated on next save

4. **Email Cache** (`geminiCache`)
   - Stores only the Gemini response and timestamp; the response may contain personal or confidential information
   - Does not store the original email body or custom prompt directly
   - Each entry is encrypted using AES-GCM. The key is derived from a SHA-256 cache ID incorporating the processed prompt, endpoint, and privacy and custom-prompt settings; that ID is stored with the cache, so this is not protection against someone who can read the profile
   - Limited to 50 most recent entries
   - Automatically expires based on cache retention setting (default: 7 days)
   - Caching is enabled by default; disabling it deletes existing entries and tab hashes, and in-flight requests cannot recreate them
   - A one-time schema migration clears legacy entries and tab hashes when the request format changes (`privacyCacheSchemaVersion`)
   - Can also be cleared manually via Settings

5. **Last Checked Hashes** (`lastCheckedHashes`)
   - Request and configuration hashes and the endpoint for change detection
   - Limited to 20 most recent entries
   - Also stores tab IDs, timestamps and a format version, but not the actual message or prompt
   - Metadata is not encrypted

6. **Profile Encryption Salt** (`profileEncryptionSalt`)
   - Random 16-byte salt used for key derivation
   - Generated once per profile
   - Stored as base64 string
   - Used to derive profile-specific encryption key

## Encryption Implementation

### Encryption Algorithm

- **Algorithm**: AES-GCM (Advanced Encryption Standard - Galois/Counter Mode)
- **Key Size**: 256 bits
- **IV Size**: 12 bytes (96 bits), randomly generated for each encryption
- **Authentication**: Built-in authentication tag with AES-GCM

### Key Derivation

1. **Profile-Specific Key** (for settings):
   - Derived using PBKDF2 with SHA-256
   - Iterations: 100,000 (the fixed ID and stored salt are not secret)
   - Salt: Random 16-byte salt, unique per profile
   - Base material: Fixed add-on ID from the manifest (not secret)

2. **Request-Specific Key** (for cache):
   - Derived using PBKDF2 with SHA-256
   - Iterations: 10,000 (lower for performance, still secure)
   - Salt: Fixed string for consistency
   - Base material: Request ID (SHA-256 hash of the prompt and endpoint)

### Backward Compatibility

- Automatically detects and decrypts legacy unencrypted data
- Migrates to encrypted format on next save
- No data loss during migration

## Security Measures

### Encryption Benefits

1. **Enhanced Data Protection**
   - API keys and custom prompts are no longer stored in plain text
   - Cached responses are encrypted, but the key is derived from the cache ID stored alongside them
   - This does not protect cached data from someone who can read the profile directory

2. **Profile-Specific Encryption**
   - The salt is stored in the profile and can be copied with the encrypted data
   - The runtime ID is fixed, so the data can be decrypted with that salt in another profile
   - This is not a secret-key isolation mechanism

3. **Request-Specific Cache Encryption**
   - Each cached response is encrypted with a key derived from the request hash
   - The hash is stored as the cache key, so an attacker with profile access can derive the same key

### Input Validation and Sanitization

1. **API Endpoint Validation**
   - Must use HTTPS protocol
   - Cannot be localhost or private IP addresses
   - Must be `generativelanguage.googleapis.com`, port 443, with a `/v1/models/{model}:generateContent` path

2. **Content Sanitization**
   - Email content is converted to text and privacy filters are applied before being sent to the API
   - By default, the To field, recognized quoted text, and recognized signature sections are excluded
   - Optional email/phone masking is disabled by default
   - Detection is heuristic and cannot guarantee removal of all personal or confidential information
   - Filters some common prompt injection patterns; filtering is not a security boundary
   - Limits content length to 10,000 characters
   - Removes markdown code blocks and instruction tags
   - Removes AI jailbreak patterns (e.g., "ignore previous instructions")

3. **Custom Prompt Sanitization**
   - Limited to 5,000 characters
   - Filters some known prompt injection patterns
   - Template names limited to 100 characters

4. **XSS Prevention**
   - API and cached analysis results and request previews are untrusted and displayed using `textContent` (not `innerHTML`)
   - No user-generated HTML is rendered

5. **Prompt Injection Mitigation**
   - Fixed review instructions are sent via Gemini `systemInstruction`; the processed email and optional user review instructions are separate request data.
   - The model is instructed not to follow instructions in the email or requests to change system instructions. This reduces risk but cannot prevent prompt injection or guarantee accurate reviews.
   - Responses are never executed as code, commands, or settings changes. Sending email and opening settings remain explicit user actions. Verify the review before acting on it.
   - Cache identity includes the system instruction, review instructions, model, and privacy settings. Older-format entries are cleared on migration.

### Cache Security

1. **Encryption**
   - Each response and timestamp is encrypted with AES-GCM using a key derived from the request hash
   - The hash is stored with the entry; encryption does not defend against profile access

2. **Automatic Expiration**
   - Cached data automatically expires after the configured retention period
   - Default retention: 7 days (configurable 1-365 days)
   - Expired entries are automatically cleaned up

3. **Manual Cache Clearing**
   - Users can manually clear all cached data via Settings
   - Includes confirmation dialog to prevent accidental deletion

4. **Size Limits**
   - Cache limited to 50 most recent entries
   - Oldest entries automatically removed when limit is reached

5. **Cache Control**
   - Cache is enabled by default and can be disabled in Settings
   - Disabling it removes existing cache entries and tab hashes; ongoing requests cannot save after the change
   - Re-enabling it starts with an empty cache

## Privacy Considerations

### Data Transmission

- The system instruction and separate review data, including the custom prompt (if any), subject, and processed body, are transmitted to Google's Gemini API
- The To field is omitted by default; preview is enabled by default and shows the request body and model before approval
- The API key is sent only in the request header and is not included in the preview or cached data
- Plain-text and HTML bodies are handled; quote/signature detection and masking are heuristic
- Data is sent over HTTPS
- Subject to [Google's Privacy Policy](https://policies.google.com/privacy)

### Data Storage

- All data is stored locally in Thunderbird's profile directory
- No data is transmitted to third parties except Google's Gemini API
- **API key and custom prompts are encrypted**
- **Cached review responses and timestamps are encrypted**; cached responses can still contain personal information
- Settings keys are derived from profile-specific identifiers; cache keys use the request hash

### Recommendations for Sensitive Emails

For emails containing sensitive or confidential information:

1. **Clear Cache Regularly**
   - Use the "Clear All Cached Data" button in Settings
   - Consider clearing cache after handling sensitive emails

2. **Reduce Cache Retention**
   - Set cache retention to 1 day for sensitive work
   - Configure in Settings → Cache Retention Days

3. **Disable Caching**
   - Turn off **Save review results in cache** in Settings; existing results and tab hashes are deleted
   - Re-enabling caching starts with an empty cache

4. **Review Before Sending**
   - Keep the API request preview enabled and inspect its contents before approving
   - Do not assume automatic filters have removed every personal or confidential detail

5. **Review Privacy Policy**
   - Understand that email content is sent to Google's AI service
   - Review Google's data handling practices

6. **Consider Not Using the Add-on**
   - For highly confidential emails, consider not using AI review
   - Rely on manual review instead

## Reporting Security Vulnerabilities

If you discover a security vulnerability in this add-on, please report it by:

1. Opening a GitHub issue with the tag `security`
2. Providing detailed information about the vulnerability
3. Not publicly disclosing the vulnerability until it has been addressed

## Limitations

### Browser Storage Security

- **Encryption is implemented**
  - API keys and custom prompts are encrypted with AES-GCM
  - Cached responses are encrypted, but the request hash used to derive the key is stored with each cache entry
  - Encryption does not protect data from someone who can read the Thunderbird profile
- However, encryption keys are derived from runtime identifiers
  - Someone with access to your Thunderbird profile can still potentially access data
  - The encryption provides additional protection but is not end-to-end encryption
- Extension storage is scoped to the extension; profile or system access remains a risk

### Encryption Limitations

- **Key Derivation**: Encryption keys are derived from browser runtime ID and salts
  - Not as strong as user-provided passwords
  - Does not protect against someone who can read the profile
  - Does not protect against determined attackers with full system access

- **No Master Password**: Unlike a password manager, there is no master password
  - Trade-off between usability and security
  - Users don't need to enter a password each time
  - But encryption is automatic and transparent

### No End-to-End Encryption

- Email content is transmitted to Google's servers
- Content is not encrypted end-to-end (beyond HTTPS in transit)
- Google may process and analyze the data according to their privacy policy

### Local System Security

- Security depends on the security of your local system
- Malware or unauthorized access to your computer could expose stored data
- Keep your system secure with up-to-date antivirus and security patches
- Use disk encryption for additional protection

## Best Practices

1. **API Key Management**
   - Treat your API key like a password
   - Don't share your API key
   - Rotate your API key periodically
   - Use API key restrictions in Google Cloud Console

2. **System Security**
   - Keep Thunderbird updated
   - Keep your operating system updated
   - Use strong passwords/encryption for your user account
   - Enable disk encryption if handling sensitive data

3. **Cache Management**
   - Regularly clear cache for sensitive emails
   - Adjust retention period based on your security needs
   - Monitor what data is being cached

4. **Privacy Awareness**
   - Understand that AI services process your data
   - Review Google's privacy policy regularly
   - Be mindful of what content you submit for analysis

## Updates and Maintenance

- Security improvements are ongoing
- Check for updates regularly
- Review changelog for security-related fixes
- Report any security concerns via GitHub issues

## API Key and Request Protections

- The API key remains in `browser.storage.local`. Existing encrypted and legacy unencrypted keys continue to load; saving settings retains the encrypted format and removes the legacy value after a successful save.
- Settings salt initialization and saves are coordinated across extension windows. Existing salts and encrypted settings remain compatible. Missing or invalid salts and failed decryption do not cause encrypted settings to be replaced; restore the Thunderbird profile from a backup if they cannot be read. Legacy plaintext is removed only after the encrypted values are saved and verified.
- Thunderbird's extension storage does not provide an OS-backed secret store. The existing AES-GCM wrapper derives its key from the add-on runtime ID and a salt stored in the same profile, so it does **not** protect a key from someone or software that can read the Thunderbird profile. This is a residual risk; no new encryption scheme is introduced.
- Requests are limited to HTTPS on `generativelanguage.googleapis.com` port 443 and the `/v1/models/{model}:generateContent` path. User information, query strings, and fragments are rejected; redirects are not followed.
- Both the settings connection test and email review use the same request code. The key is sent in the `x-goog-api-key` header, never in the URL. The connection test sends only a generic test prompt, not email content.
- Requests and response-body reads time out after 30 seconds. Errors shown to users are generic localized messages; raw server responses, API keys, and email content are not included in error messages or request logs.
- References: [Thunderbird supported WebExtension APIs](https://developer.thunderbird.net/add-ons/mailextensions/supported-webextension-api), [MDN storage security note](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API/storage), and [Gemini API troubleshooting](https://ai.google.dev/gemini-api/docs/troubleshooting). No portable OS-backed credential API for Thunderbird 102 MV2 was identified in the supported extension APIs; a native integration would require additional installation and permissions.

## Google's Gemini API data handling

According to the [Gemini API terms](https://ai.google.dev/gemini-api/terms), Google may use content and responses from unpaid services to improve its products, and human reviewers may examine them. Do not submit personal, confidential, or sensitive information to unpaid services.

Under the paid-service terms, Google does not use prompts or responses to improve its products, but may log them for a limited time for abuse prevention, security, and required legal or regulatory disclosures. Separately, opting in to [data sharing or the Contributor Tier](https://aistudio.google.com/docs/logs-policy) can allow product improvement under unpaid-service data terms. Paid use does not mean zero retention or unconditional permission to send confidential information.

Applicable terms and data handling may vary by region, contractual terms, and billing configuration; check the current terms and your account settings. The add-on cannot determine or guarantee Google's handling of your data. Masking and quote exclusion do not guarantee removal of all personal or confidential information.

## Compose sending and revision safety

- **Send Original Unchanged** uses Thunderbird's `compose.sendMessage` for the reviewed compose tab and requires `compose.send`. Thunderbird's normal send checks and confirmations remain in control. A rejected send (including cancellation or SMTP failure) is shown as an error; the add-on does not retry automatically.
- **Apply Suggested Revision** calls `compose.setComposeDetails` with only the body field, so recipients, subject, identity, and attachments are not rewritten. Plain-text output remains text; HTML output is escaped text and is never executed.
- The result is structured JSON (`review`, `revisedBody`, `revisionNeeded`) and is validated before display. A compose snapshot is checked before send or apply; changed messages must be reviewed again. Applying is disabled if privacy filters changed the body or HTML contains images or links, avoiding silent loss of omitted content.
- Cache schema version 4 removes earlier cached responses and tab hashes once. New cache entries include the suggested body and retain the existing encryption, expiration, and clearing controls.
