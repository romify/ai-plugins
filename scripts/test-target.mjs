import { entrypoint, hasCommand, marketName, options, run, targetDir, targets } from './common.mjs';
import { smoke } from './smoke-mcp.mjs';
import { validate } from './validate.mjs';

entrypoint(import.meta.url, async (args) => {
  const config = options(args, {}, true);
  const [target] = config.positionals;
  if (config.positionals.length !== 1 || !targets.includes(target)) throw new Error(`Choose one of: ${targets.join(', ')}`);
  await validate(config, [target]);
  await smoke(config);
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
    case 'gemini-cli':
      if (hasCommand('gemini')) run('gemini', ['extensions', 'list']);
      else console.log('Gemini CLI check skipped: gemini is not installed.');
      break;
    default:
      console.log('Complete the client checklist in README with the intended account.');
  }
});
