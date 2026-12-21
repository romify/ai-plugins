import assert from 'node:assert/strict';
import {test} from 'node:test';
import {hostedFiles} from '../scripts/build-chatgpt.mjs';
import {packageFiles} from '../scripts/build.mjs';
import {options, targets} from '../scripts/common.mjs';

const config = options([]);
const skillPath = 'skills/romify-sign-in/SKILL.md';

for (const target of [...targets, 'chatgpt-hosted']) {
  test(`${target} routes sign-in and sign-out separately from workspace setup`, () => {
    const files = target === 'chatgpt-hosted'
      ? hostedFiles({ ...config, hub: 'https://development.example' }, 'asdk_app_test')
      : packageFiles(target, config);
    const instructions = target === 'copilot-m365'
      ? JSON.parse(files['declarativeAgent.json']).instructions
      : files[skillPath] ?? files['sign-in-instructions.md'];
    assert.match(instructions, /romify_get_principal/);
    assert.match(instructions, /romify_sign_out/);
    assert.match(instructions, /[Oo]n(?:ly on)? (?:a request to )?sign.?out/);
    assert.match(instructions, /all chats/i);
    assert.match(instructions, /sign in.+settings|settings.+sign-in/);
    assert.match(instructions, /[Nn]ever .+sign in for the user/);
    const general = files['skills/romify/SKILL.md'];
    if (general) {
      assert.doesNotMatch(general.split('\n')[2], /sign in|sign out/);
      assert.match(general, /use romify-sign-in instead of onboarding/);
    }
  });
}
