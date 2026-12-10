import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
export const [connection, platforms, meta, guidance, conversation, { version }, submission] = await Promise.all([
  readJson(join(root, 'config/environments.json')),
  readJson(join(root, 'config/platforms.json')),
  readJson(join(root, 'shared/plugin-meta.json')),
  readJson(join(root, 'shared/guidance/routes.json')),
  readFile(join(root, 'shared/guidance/conversation.md'), 'utf8'),
  readJson(join(root, 'package.json')),
  readJson(join(root, 'config/submission.json')),
]);

export const targets = ['openai', 'claude', 'github-copilot', 'copilot-m365', 'gemini-cli', 'gemini-app', 'gemini-enterprise'];
export const archiveTargets = ['claude', 'openai', 'gemini-cli'];
export const catalogs = {
  openai: '.agents/plugins/marketplace.json',
  claude: '.claude-plugin/marketplace.json',
  'github-copilot': '.github/plugin/marketplace.json',
};
export const scopes = ['romify:read', 'romify:write', 'romify:external', 'romify:account'];
// Used for production checks, never to select the build's connection.
export const productionHub = 'https://hub.romify.io';

export function options(args, extra = {}, allowPositionals = false) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals,
    options: extra,
  });
  const { target } = values;
  if (target && !targets.includes(target)) throw new Error(`Unknown target "${target}".`);
  const { hub } = connection;
  return {
    ...values, ...connection, positionals,
    mcp: `${hub}/mcp`,
    privacy: `${hub}${meta.privacyPath}`,
    terms: `${hub}${meta.termsPath}`,
  };
}

export const targetDir = (target) => join(root, 'dist', target);
export const catalogSource = (target) => `./dist/${target === 'openai' ? 'openai-codex' : target}`;
export const archivePath = (config, target) => join(targetDir('archives'), `${config.name}-${target}.zip`);
export const marketName = (target) => `romify-${target}`;

export async function statIfPresent(stat, path) {
  try {
    return await stat(path);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

export function entrypoint(url, main) {
  if (process.argv[1] && fileURLToPath(url) === process.argv[1]) {
    main(process.argv.slice(2)).catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }
}

export async function write(path, contents) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
}

export const json = (data) => `${JSON.stringify(data, null, 2)}\n`;

export function run(command, args, { cwd = root, capture = false } = {}) {
  const result = spawnSync(command, args, capture ? { cwd, encoding: 'utf8' } : { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed (${result.signal ?? result.status}).${capture ? ` ${result.stderr?.trim() || result.stdout?.trim() || ''}` : ''}`);
  }
  if (capture === 'stdout-or-stderr') return result.stdout.trim() ? result.stdout : result.stderr;
  return result.stdout ?? '';
}

export function hasCommand(command) {
  const result = spawnSync(command, ['--version'], { stdio: 'ignore' });
  if (result.error?.code === 'ENOENT') return false;
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} --version failed; check your installation.`);
  return true;
}
