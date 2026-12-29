'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { compareVersions, createReleaseVersion } = require('../scripts/release-version');

test('creates a four-component UTC version and matching tag', () => {
  const result = createReleaseVersion(new Date('2026-04-05T23:59:59-07:00'), 42, 1);
  assert.deepEqual(result, {
    version: '2026.4.6.42001',
    tagName: 'v2026.4.6.42001',
  });
});

test('versions increase across same-day runs, reruns, and UTC dates', () => {
  const date = new Date('2026-04-05T12:00:00Z');
  const first = createReleaseVersion(date, 42, 1).version;
  const rerun = createReleaseVersion(date, 42, 2).version;
  const nextRun = createReleaseVersion(date, 43, 1).version;
  const nextDay = createReleaseVersion(new Date('2026-04-06T00:00:00Z'), 1, 1).version;

  assert.equal(compareVersions(rerun, first), 1);
  assert.equal(compareVersions(nextRun, rerun), 1);
  assert.equal(compareVersions(nextDay, nextRun), 1);
  assert.equal(compareVersions('2026.4.5.42001', '2026.4.5'), 1);
});

test('rejects invalid dates and sequence values that could overflow the version format', () => {
  assert.throws(() => createReleaseVersion(new Date('invalid'), 1, 1), TypeError);
  assert.throws(() => createReleaseVersion(new Date(), 0, 1), RangeError);
  assert.throws(() => createReleaseVersion(new Date(), 1, 0), RangeError);
  assert.throws(() => createReleaseVersion(new Date(), 1, 1000), RangeError);
  assert.throws(() => createReleaseVersion(new Date(), 1_000_000, 1), RangeError);
});

test('compares valid one-to-four component numeric versions', () => {
  assert.equal(compareVersions('2026.4.5.12', '2026.4.5.13'), -1);
  assert.equal(compareVersions('2026.4.5', '2026.4.5.0'), 0);
  assert.throws(() => compareVersions('2026.04.5', '2026.4.5'), TypeError);
  assert.throws(() => compareVersions('2026.4.5.1.1', '2026.4.5.1'), TypeError);
});
