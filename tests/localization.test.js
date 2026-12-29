'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.join(__dirname, '..');
const localeDirectory = path.join(root, '_locales');
const locales = fs.readdirSync(localeDirectory).filter(locale =>
  fs.existsSync(path.join(localeDirectory, locale, 'messages.json'))
);

test('all supported locales define the same message keys', () => {
  const catalogs = locales.map(locale => ({
    locale,
    messages: JSON.parse(fs.readFileSync(
      path.join(localeDirectory, locale, 'messages.json'), 'utf8'
    ))
  }));
  const expected = Object.keys(catalogs.find(catalog => catalog.locale === 'en').messages).sort();

  for (const { locale, messages } of catalogs) {
    assert.deepEqual(Object.keys(messages).sort(), expected, `${locale} message keys`);
    for (const [key, value] of Object.entries(messages)) {
      assert.equal(typeof value.message, 'string', `${locale}.${key} message`);
      assert.ok(value.message.trim(), `${locale}.${key} is not empty`);
    }
  }
});

test('initial prompt template options use localized messages', () => {
  const popup = fs.readFileSync(path.join(root, 'popup.html'), 'utf8');

  for (const key of ['templateOption1', 'templateOption2', 'templateOption3']) {
    assert.match(popup, new RegExp(`<option[^>]*data-i18n="${key}"`));
  }
});

test('results provide one localized return-to-compose action', () => {
  const popup = fs.readFileSync(path.join(root, 'popup.html'), 'utf8');
  assert.match(popup, /<button id="return-to-compose"[^>]*data-i18n="returnToComposeButton"/);
  assert.doesNotMatch(popup, /id="(?:send-anyway|edit-email)"/);
  for (const locale of locales) {
    const messages = JSON.parse(fs.readFileSync(path.join(localeDirectory, locale, 'messages.json'), 'utf8'));
    assert.ok(messages.returnToComposeButton.message.trim(), locale);
    assert.equal(messages.sendAnywayButton, undefined, locale);
    assert.equal(messages.editEmailButton, undefined, locale);
  }
});
