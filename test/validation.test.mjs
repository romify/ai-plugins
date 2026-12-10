import assert from 'node:assert/strict';
import { test } from 'node:test';
import { options, productionHub } from '../scripts/common.mjs';
import { checkCopy, checkText } from '../scripts/validate.mjs';

test('output validation rejects URLs from another Hub and unapproved hosts', () => {
  const config = options([]);
  const otherHub = config.hub === productionHub ? 'https://other-hub.example' : productionHub;
  assert.doesNotThrow(() => checkText(config.mcp, 'manifest', config, 'gemini-app'));
  assert.throws(() => checkText(`${otherHub}/mcp`, 'manifest', config, 'gemini-app'), /unexpected URL/);
  assert.throws(() => checkText('https://example.invalid/details', 'manifest', config, 'gemini-app'), /unexpected URL/);
});

test('output validation rejects staff access and credentials', () => {
  const config = options([]);
  assert.throws(() => checkText('romify:admin', 'manifest', config, 'claude'), /internal Romify permission/);
  assert.throws(() => checkText('client_secret: example', 'manifest', config, 'claude'), /secret-like/);
});

test('event-team copy rejects technical terms without censoring parts of words', () => {
  assert.doesNotThrow(() => checkCopy('Capture leads and follow up after the show.', 'listing'));
  assert.throws(() => checkCopy('Connect using OAuth.', 'listing'), /technical wording: OAuth/);
});
