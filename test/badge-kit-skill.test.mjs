import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const skillUrl = new URL('../skills/romify-events/SKILL.md', import.meta.url);

test('the event skill leaves badge-kit request details to live guidance', async () => {
  const skill = await readFile(skillUrl, 'utf8');
  assert.match(skill, /read `badge-scanning`/);
  const badgeKitSection = skill.slice(skill.indexOf('Read the live badge-scanning guidance.'));
  assert.match(badgeKitSection, /^Read the live badge-scanning guidance\./);
  // Do not embed badge-kit tool names, argument keys, or enum codes here.
  // Routing to live guidance prevents stale or removed contract names.
  assert.doesNotMatch(badgeKitSection, /\bromify_[a-z0-9_]+|\b[A-Z]+(?:_[A-Z]+)+\b|\b[a-z][a-z]+[A-Z][A-Za-z]+\b|\b(?:body|query|path|mode)\s*[:.]|\x60[^\x60]+\x60/);
  assert.doesNotMatch(badgeKitSection, /\b(?:explicit AI option|save without enabling QR|saving does not switch)\b/i);
});
