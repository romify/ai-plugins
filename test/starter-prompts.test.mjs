import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hostedFiles } from '../scripts/build-chatgpt.mjs';
import { meta, options, readJson } from '../scripts/common.mjs';

test('the hosted listing and skill detection examples use the same promoted prompts', async () => {
  const examples = await readJson(new URL('./trigger-prompts.json', import.meta.url));
  const expected = meta.prompts.map(([, text]) => text);
  const files = hostedFiles({ ...options([]), hub: 'https://development.example' }, 'asdk_app_test123');
  const manifest = JSON.parse(files['.codex-plugin/plugin.json']);
  assert.deepEqual(manifest.interface.defaultPrompt, expected);
  for (const [index, skill] of ['romify', 'romify-onboarding', 'romify-leads'].entries()) {
    assert.ok(examples[skill]?.includes(expected[index]), `Missing promoted prompt in ${skill} routing examples`);
    assert.ok(files[`skills/${skill}/SKILL.md`], `Missing ${skill} in the hosted package`);
  }
});
