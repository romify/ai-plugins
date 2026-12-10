import { basename } from 'node:path';
import { entrypoint, guidance, hasCommand, marketName, options, run, targetDir, targets, version } from './common.mjs';
import { smoke } from './smoke-mcp.mjs';
import { validate } from './validate.mjs';

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { 'skip-live': { type: 'boolean' } }, true);
  const [target] = config.positionals;
  if (config.positionals.length !== 1 || !targets.includes(target)) throw new Error(`Choose one of: ${targets.join(', ')}`);
  await validate(config, [target]);
  switch (target) {
    case 'claude':
      if (hasCommand('claude')) run('claude', ['--plugin-dir', targetDir(target), 'plugin', 'details', config.name]);
      else console.log('Claude Code check skipped: claude is not installed.');
      break;
    case 'openai':
      if (hasCommand('codex')) {
        const { installed } = JSON.parse(run('codex', ['plugin', 'list', '--marketplace', marketName(target), '--json'], { capture: true }));
        if (!installed.some(({ name, enabled }) => name === config.name && enabled)) {
          throw new Error(`Codex has not enabled ${config.name}; run deploy:openai first.`);
        }
        const servers = JSON.parse(run('codex', ['mcp', 'list', '--json'], { capture: true }));
        if (!servers.some(({ name, enabled, transport }) => name === config.name && enabled && transport?.url === config.mcp)) {
          throw new Error(`Codex did not load the ${config.name} MCP connection from the installed package.`);
        }
        console.log(`PASS: ${config.name} is enabled in Codex and its MCP connection is available for sign-in.`);
      } else console.log('Codex marketplace check skipped: codex is not installed.');
      break;
    case 'github-copilot':
      if (hasCommand('copilot')) run('copilot', ['plugin', 'list']);
      else console.log('GitHub Copilot check skipped: copilot is not installed.');
      break;
    case 'gemini-cli': {
      if (!hasCommand('gemini')) {
        console.log('Gemini CLI check skipped: gemini is not installed.');
        break;
      }
      // Gemini CLI 0.73 writes the extension list to stderr even in JSON mode.
      const extensions = JSON.parse(run('gemini', ['extensions', 'list', '--output-format', 'json'], { capture: 'stdout-or-stderr' }));
      const extension = extensions.find(({ name }) => name === config.name);
      if (!extension?.isActive || extension.version !== version) {
        throw new Error(`Gemini CLI has not enabled ${config.name} ${version}; deploy the current extension and try again.`);
      }
      const server = extension.mcpServers?.[config.name];
      if (server?.httpUrl !== config.mcp || !server.oauth?.enabled) {
        throw new Error('Gemini CLI did not load the Romify connection for the configured Hub.');
      }
      const skills = new Set(extension.skills?.map(({ name }) => name));
      if (!extension.contextFiles?.some((path) => basename(path) === 'GEMINI.md') || guidance.skills.some(({ name }) => !skills.has(name))) {
        throw new Error('Gemini CLI did not load the Romify context and skills.');
      }
      console.log(`PASS: ${config.name} is enabled in Gemini CLI with its connection, context, and skills.`);
      break;
    }
    default:
      console.log('Complete the client checklist in README with the intended account.');
  }
  if (!config['skip-live']) await smoke(config);
});
