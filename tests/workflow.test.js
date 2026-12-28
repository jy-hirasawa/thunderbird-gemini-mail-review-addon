'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const workflow = fs.readFileSync(path.join(__dirname, '../.github/workflows/build-and-release.yml'), 'utf8');

test('build triggers include develop pushes and pull requests', () => {
  for (const event of ['push', 'pull_request']) {
    const match = workflow.match(new RegExp(`^  ${event}:\\n    branches:\\n((?:      - [^\\n]+\\n)+)`, 'm'));
    assert.ok(match, `${event} branch filter is present`);
    const branches = match[1].trim().split('\n').map(line => line.trim().replace(/^- /, ''));
    assert.deepEqual(branches, ['main', 'master', 'develop']);
  }
  assert.match(workflow, /^  workflow_dispatch:\s*$/m);
});

test('release requires a successful build and a push to main', () => {
  const release = workflow.match(/^  release:\n((?:    .*\n|\n)+)/m);
  assert.ok(release, 'release job is present');
  assert.match(release[1], /^    if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main' && needs\.build\.result == 'success'$/m);
  assert.match(release[1], /^    needs: build$/m);
});

test('release verifies the downloaded XPI checksum before publishing', () => {
  const download = workflow.indexOf('      - name: Download build artifact');
  const verify = workflow.indexOf('      - name: Verify XPI checksum');
  const releaseCheck = workflow.indexOf('      - name: Check release tag and version ordering');
  const createRelease = workflow.indexOf('      - name: Create Release');

  assert.ok(download >= 0 && verify > download, 'checksum verification follows artifact download');
  assert.ok(releaseCheck > verify && createRelease > verify, 'checksum verification precedes release steps');
  assert.match(workflow.slice(verify, releaseCheck), /run: sha256sum --check SHA256SUMS/);
});

test('release action targets the built commit and requires every asset', () => {
  const releaseAction = workflow.slice(workflow.indexOf('      - name: Create Release'));
  assert.match(releaseAction, /^\s+target_commitish: \$\{\{ github\.sha \}\}$/m);
  assert.match(releaseAction, /^\s+fail_on_unmatched_files: true$/m);
});
