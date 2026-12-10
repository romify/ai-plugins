import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hostedFiles } from '../scripts/build-chatgpt.mjs';
import { packageFiles } from '../scripts/build.mjs';
import { options, productionHub } from '../scripts/common.mjs';

const developmentConfig = { ...options([]), hub: 'https://development.example' };

test('hosted workspace package requires the registered app and contains no raw MCP manifest', () => {
  const config = developmentConfig;
  const files = hostedFiles(config, 'plugin_asdk_app_test123');
  const manifest = JSON.parse(files['.codex-plugin/plugin.json']);
  assert.equal(manifest.name, config.name);
  assert.equal(manifest.interface.displayName, config.displayName);
  assert.equal(manifest.apps, './.app.json');
  assert.equal(manifest.mcpServers, undefined);
  assert.deepEqual(JSON.parse(files['.app.json']), {
    apps: { romify: { id: 'asdk_app_test123', required: true } },
  });
  assert.deepEqual(Object.keys(files).filter((path) => path.includes('mcp.json')), []);
  const portable = packageFiles('openai', config);
  const skills = Object.keys(portable).filter((path) => path.startsWith('skills/'));
  assert.ok(skills.length > 0);
  for (const path of skills) assert.equal(files[path], portable[path]);
});

test('hosted workspace package rejects missing IDs, URLs, and the production Hub', () => {
  assert.throws(() => hostedFiles(developmentConfig, undefined), /--app-id/);
  assert.throws(() => hostedFiles(developmentConfig, 'https://example.invalid/plugins/asdk_app_test123'), /--app-id/);
  assert.throws(() => hostedFiles({ ...developmentConfig, hub: productionHub }, 'asdk_app_test123'), /development only/);
});
