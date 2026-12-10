import { mkdir, readFile, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { build } from './build.mjs';
import {
  archivePath, entrypoint, hasCommand, json, marketName, options, productionHub, readJson, root, run,
  statIfPresent, targetDir, targets, write,
} from './common.mjs';
import { validate } from './validate.mjs';

const cli = { claude: 'claude', openai: 'codex', 'github-copilot': 'copilot', 'copilot-m365': 'wiqd', 'gemini-cli': 'gemini' };

function signIn(command, args, instructions) {
  try {
    return run(command, args, { capture: true });
  } catch (error) {
    throw new Error(`Could not confirm ${command} sign-in. ${instructions}`, { cause: error });
  }
}

function preflight(config, target) {
  const command = cli[target];
  if (command && !hasCommand(command)) throw new Error(`${target}: install the ${command} CLI and sign in before deploying.`);
  if (target === 'claude') signIn(command, ['auth', 'status'], 'Run claude auth login.');
  if (target === 'openai') signIn(command, ['login', 'status'], 'Run codex login.');
  if (target === 'copilot-m365') {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(config.tenant ?? '')) {
      throw new Error('copilot-m365: pass --tenant with the intended Microsoft 365 tenant ID.');
    }
    const status = signIn(command, ['auth', 'status', '--json'], 'Run wiqd auth login --interactive in the intended tenant.');
    if (!status.toLowerCase().includes(config.tenant.toLowerCase())) {
      throw new Error('copilot-m365: the sign-in status did not confirm the requested tenant.');
    }
  }
  if (['github-copilot', 'copilot-m365', 'gemini-cli'].includes(target) && !config['confirm-access']) {
    throw new Error(`${target}: sign in to ${command}, check the selected account and permissions in README, then pass --confirm-access.`);
  }
}

async function confirmProduction(config, selected) {
  if (config.hub !== productionHub) return;
  if (!process.stdin.isTTY) throw new Error('Production deployment requires a terminal for typed confirmation.');
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (await terminal.question(`Deploy ${selected.join(', ')} for production? Type "deploy prod": `) !== 'deploy prod') {
      throw new Error('Production deployment cancelled.');
    }
  } finally {
    terminal.close();
  }
}

function known(list, marketplace) {
  return (Array.isArray(list) ? list : list.marketplaces ?? []).some(({ name }) => name === marketplace);
}

async function microsoft(config, dir) {
  const project = join(homedir(), '.romify-plugins', 'copilot-m365', config.tenant.toLowerCase(), new URL(config.hub).hostname);
  await mkdir(project, { recursive: true, mode: 0o700 });
  const runner = (args) => run('wiqd', args, { cwd: project });
  const pkg = join(project, 'appPackage');
  if (!(await statIfPresent(stat, join(project, 'm365agents.yml')))) {
    runner(['plugin', 'create', '--name', config.name, '--output', project]);
  }
  const appPath = join(pkg, 'manifest.json');
  const generatedApp = await readJson(appPath);
  if (!generatedApp.copilotAgents?.declarativeAgents?.length) {
    runner(['plugin', 'add', 'agent', '--name', config.name]);
  }
  const app = await readJson(appPath);
  const agentPath = join(pkg, app.copilotAgents.declarativeAgents[0].file);
  const agent = await readJson(agentPath);
  if (!agent.actions?.length) {
    runner(['agent', 'add', 'action', '--mcp-server-url', config.mcp, '--mcp-auth-type', 'oauth-dynamic']);
  }
  const generatedAgent = await readJson(agentPath);
  const actionPath = join(pkg, generatedAgent.actions[0].file);
  const generatedAction = await readJson(actionPath);
  const sourceAction = await readJson(join(dir, 'romify-action.json'));
  const auth = generatedAction.runtimes?.find(({ type }) => type === 'RemoteMCPServer')?.auth;
  if (auth?.type !== 'OAuthPluginVault' || !auth.reference_id) throw new Error('WIQD did not generate a DCR auth configuration reference.');
  sourceAction.runtimes[0].auth = auth;
  const sourceAgent = await readJson(join(dir, 'declarativeAgent.json'));
  const sourceApp = await readJson(join(dir, 'manifest.json'));
  await write(actionPath, json(sourceAction));
  await write(agentPath, json({ ...sourceAgent, actions: generatedAgent.actions }));
  await write(appPath, json({
    ...app, developer: sourceApp.developer, name: sourceApp.name,
    description: sourceApp.description, icons: sourceApp.icons, accentColor: sourceApp.accentColor,
  }));
  for (const icon of Object.values(sourceApp.icons)) {
    await write(join(pkg, icon), await readFile(join(dir, icon)));
  }
  for (const file of ['LICENSE', 'NOTICE', 'README.md']) {
    await write(join(pkg, file), await readFile(join(dir, file)));
  }
  // WIQD's scaffold uses its own dev profile; the project directory isolates each Hub.
  runner(['plugin', 'validate', '--mode', 'source', '--env', 'dev']);
  runner(['plugin', 'provision', '--env', 'dev']);
  const zip = archivePath(config, 'copilot-m365');
  await mkdir(dirname(zip), { recursive: true });
  runner(['plugin', 'package', '--env', 'dev', '--output', zip]);
  console.log(`Provisioned in the selected tenant. Sideload ZIP: ${zip}`);
}

async function deploy(config, target) {
  await build(config, [target]);
  await validate(config, [target]);
  const marketplace = marketName(target);
  const id = `${config.name}@${marketplace}`;
  const dir = targetDir(target);
  switch (target) {
    case 'openai': {
      const list = JSON.parse(run('codex', ['plugin', 'marketplace', 'list', '--json'], { capture: true }));
      const source = list.marketplaces.find(({ name }) => name === marketplace);
      if (source && resolve(source.root) !== resolve(root)) {
        throw new Error(`Codex marketplace ${marketplace} points to a different checkout. Remove it explicitly before deploying this one.`);
      }
      if (!source?.marketplaceSource) {
        run('codex', ['plugin', 'marketplace', 'add', root]);
      }
      run('codex', ['plugin', 'add', id]);
      console.log(`Sign in to the bundled connection: codex mcp login ${config.name} --oauth-client-registration dcr`);
      console.log('ChatGPT desktop: restart the app, open Plugins, select the Romify marketplace and install the same package.');
      break;
    }
    case 'claude': {
      const list = JSON.parse(run('claude', ['plugin', 'marketplace', 'list', '--json'], { capture: true }));
      if (known(list, marketplace)) run('claude', ['plugin', 'marketplace', 'update', marketplace]);
      else run('claude', ['plugin', 'marketplace', 'add', root]);
      const installed = JSON.parse(run('claude', ['plugin', 'list', '--json'], { capture: true }));
      run('claude', ['plugin', installed.some((plugin) => plugin.id === id) ? 'update' : 'install', id]);
      console.log(`claude.ai: Customize → Plugins → Add → Upload plugin, select ${archivePath(config, target)}, then connect Romify.`);
      break;
    }
    case 'github-copilot': {
      const list = JSON.parse(run('copilot', ['plugin', 'marketplace', 'list', '--json'], { capture: true }));
      if (known(list, marketplace)) run('copilot', ['plugin', 'marketplace', 'update', marketplace]);
      else run('copilot', ['plugin', 'marketplace', 'add', root]);
      const installed = JSON.parse(run('copilot', ['plugin', 'list', '--json'], { capture: true }));
      run('copilot', ['plugin', installed.some((plugin) => plugin.name === config.name && plugin.marketplace === marketplace) ? 'update' : 'install', id]);
      break;
    }
    case 'copilot-m365':
      await microsoft(config, dir);
      break;
    case 'gemini-cli':
      run('gemini', ['extensions', config.hub === productionHub ? 'install' : 'link', dir]);
      break;
    case 'gemini-app':
    case 'gemini-enterprise':
      console.log(`Open ${join(dir, 'README.md')} for the console setup. No remote changes were made.`);
      break;
  }
}

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { tenant: { type: 'string' }, 'confirm-access': { type: 'boolean' } }, true);
  const [target, ...rest] = config.positionals;
  if (rest.length || (!targets.includes(target) && target !== 'active')) throw new Error(`Choose active or one of: ${targets.join(', ')}`);
  const selected = target === 'active' ? (await readJson(join(root, 'config/targets.json'))).deploy : [target];
  if (!Array.isArray(selected) || !selected.length || new Set(selected).size !== selected.length || selected.some((item) => !targets.includes(item))) {
    throw new Error('config/targets.json must contain a nonempty list of distinct deploy targets.');
  }
  for (const item of selected) preflight(config, item);
  await confirmProduction(config, selected);
  for (const item of selected) await deploy(config, item);
});
