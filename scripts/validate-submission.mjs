import { createHash } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';
import { unzipSync } from 'fflate';
import { imageSize } from 'image-size';
import MarkdownIt from 'markdown-it';
import { parse as parseYaml } from 'yaml';
import { archivePath, entrypoint, options, productionHub, root, submission, targetDir } from './common.mjs';
import { validatePortablePlugin } from './validate.mjs';

const apacheChecksum = 'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30';
const notice = await readFile(join(root, 'NOTICE'));
const markdown = new MarkdownIt();
const windowsDevice = /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i;
const forbiddenEntry = /^(?:\.ds_store|thumbs\.db|desktop\.ini|__macosx|\.git|\.gitmodules)$/i;
const packageManager = /^(?:\.npmrc|\.yarnrc(?:\.yml)?|\.pnpmfile\.cjs|\.pnpmrc|\.yarn|(?:package(?:-lock)?|composer|deno|jsr)\.json|(?:yarn|bun|uv|poetry|pdm|pipfile|composer|cargo)\.lock|bun\.lockb|pnpm-(?:lock|workspace)\.yaml|pyproject\.toml|pipfile|requirements\.txt|cargo\.toml)$/i;
const launcher = /^(?:npx|npm|npm-exec|pnpm|pnpx|yarn|bunx|bun|uvx|uv|pipx|docker|podman)(?:\.cmd|\.exe)?$/i;
const credentialKey = /^(?:clientsecret|accesstoken|refreshtoken|idtoken|bearertoken|token|apikey|authorization|password|passcode|privatekey|secret|reviewer(?:email|username|login|credentials|password|account)|credentials)$/i;
const credentialText = /-----BEGIN [^-]*PRIVATE KEY-----|\bBearer\s+[\w.-]{16,}|\beyJ[\w-]+\.[\w-]+\.[\w-]+\b|(?:^|[\s"'\x60])(?:reviewer[ _-]?(?:email|login|username|password|credentials|account)|password|passcode|api[_-]?key|(?:access|refresh|bearer)[_-]?token|client[_-]?secret)["'\x60]?\s*[:=]\s*\S/im;
const reservedName = /^(?:claude|anthropic|openai|official|plugin)$|\b(?:official|endorsed)\b/i;
const imageFormats = new Set(['png', 'jpg', 'gif', 'webp']);
const fontSignature = /^(?:wOF2|wOFF|OTTO|ttcf|true)$/;
const componentKeys = ['commands', 'agents', 'skills', 'hooks', 'mcpServers', 'outputStyles', 'lspServers', 'monitors', 'settings', 'icon'];
const urlFields = ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'];
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const length = (value) => [...value].length;

function https(value) {
  if (typeof value !== 'string' || !/^https:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

function relativePath(path) {
  return typeof path === 'string' && path.startsWith('./') && path.length > 2
    && !path.includes('\\') && !path.slice(2).split('/').some((part) => part === '..');
}

function inspectObject(value, path, require, target) {
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    const location = `${path}.${key}`;
    const normalized = key.replace(/[^a-z]/gi, '');
    require(!credentialKey.test(normalized), `${location}: credentials must not be included`);
    if (/^headers$/i.test(key)) require(item && typeof item === 'object' && !Object.keys(item).length, `${location}: custom headers are not allowed`);
    if (target === 'claude' && key === 'command' && typeof item === 'string') {
      const executable = item.trim().split(/\s/)[0].replace(/['"]/g, '').split(/[\\/]/).at(-1);
      require(!launcher.test(executable), `${location}: package launchers are not allowed`);
    }
    if (target === 'openai') {
      require(!/^(?:hooks|lifecyclehooks)$/i.test(normalized), `${location}: lifecycle hooks are not allowed`);
      if (typeof item === 'string') require(!/\.app\.json(?:$|[?#])/i.test(item), `${location}: hosted app references are not allowed`);
    }
    inspectObject(item, location, require, target);
  }
}

async function directoryEntries(dir, base = '') {
  const entries = [];
  for (const name of await readdir(join(dir, base))) {
    const path = posix.join(base, name);
    const full = join(dir, path);
    const stat = await lstat(full);
    if (stat.isDirectory()) {
      entries.push({ path, kind: 'directory' }, ...await directoryEntries(dir, path));
    } else if (stat.isFile()) {
      entries.push({ path, kind: 'file', bytes: await readFile(full) });
    } else {
      entries.push({ path, kind: stat.isSymbolicLink() ? 'symlink' : 'special file' });
    }
  }
  return entries;
}

function zipEntries(bytes) {
  const names = new Set();
  const files = unzipSync(bytes, { filter: ({ name }) => {
    if (names.has(name)) throw new Error('Submission ZIP has duplicate entries');
    names.add(name);
    return true;
  } });
  return Object.entries(files).map(([path, data]) => ({
    path: path.replace(/\/$/, ''),
    kind: path.endsWith('/') ? 'directory' : 'file',
    bytes: Buffer.from(data),
  }));
}

function inspectClaude(entries, documents, settings, require, config) {
  const manifestPath = '.claude-plugin/plugin.json';
  const plugin = documents.get(manifestPath) ?? {};
  require(/^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(plugin.name ?? ''), `${manifestPath}: name must be lowercase letters, digits, and hyphens (1–64 characters)`);
  for (const field of ['description', 'version', 'repository']) {
    require(isText(plugin[field]), `${manifestPath}: ${field} is required`);
  }
  require(https(plugin.homepage), `${manifestPath}: homepage must be an absolute HTTPS URL`);
  require(isText(plugin.displayName) && /^[\x20-\x7e]+$/.test(plugin.displayName),
    `${manifestPath}: displayName must use visible ASCII characters`);
  require(https(settings.supportURL), 'supportURL needs a value from Romify (HTTPS)');
  for (const key of componentKeys) {
    for (const path of [plugin[key]].flat().filter((value) => typeof value === 'string')) {
      require(relativePath(path), `${manifestPath}: ${key} path must start with ./ and stay inside the plugin folder`);
      if (relativePath(path)) require(entries.has(posix.normalize(path)), `${manifestPath}: missing component ${key}: ${path}`);
    }
  }
  const readme = entries.get('README.md')?.bytes?.toString() ?? '';
  const prose = markdown.parse(readme, {}).flatMap((token) =>
    token.type === 'inline' ? token.children.filter(({ type }) => type === 'text').map(({ content }) => content) : []);
  require((prose.join(' ').match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length >= 40,
    'README.md: include at least 40 words outside code blocks');

  const connections = ['.mcp.json', ...[plugin.mcpServers].flat().filter((path) => relativePath(path)).map((path) => posix.normalize(path))];
  const definitions = connections.flatMap((path) => Object.values(documents.get(path)?.mcpServers ?? {}));
  if (plugin.mcpServers && !Array.isArray(plugin.mcpServers) && typeof plugin.mcpServers === 'object') {
    definitions.push(...Object.values(plugin.mcpServers.mcpServers ?? plugin.mcpServers));
  }
  require(definitions.length > 0, 'Claude package: missing remote MCP server');
  for (const [index, server] of definitions.entries()) {
    require(server?.type === 'http' && https(server.url), `Claude MCP server ${index + 1}: use type http and an absolute HTTPS URL without credentials`);
    require(server?.url === config.mcp, `Claude MCP server ${index + 1}: must connect only to the production Romify endpoint`);
  }
}

function inspectOpenai(entries, documents, settings, require, config) {
  const plugin = documents.get('plugin.json') ?? {};
  try {
    validatePortablePlugin(plugin);
  } catch (error) {
    require(false, error.message);
  }
  const ui = plugin.extensions?.['com.openai']?.interface ?? {};
  for (const [key, max] of [['displayName', 30], ['shortDescription', 30], ['longDescription', 4000]]) {
    require(isText(ui[key]) && length(ui[key]) <= max, `OpenAI ${key}: required, maximum ${max} characters`);
  }
  require(Array.isArray(ui.defaultPrompt) && ui.defaultPrompt.length <= 3
    && ui.defaultPrompt.every((prompt) => isText(prompt) && length(prompt) <= 128),
  'OpenAI defaultPrompt: at most 3 prompts of 128 characters each');
  for (const key of urlFields) {
    require(https(settings[key]) && https(ui[key]), `${key} needs a value from Romify (HTTPS)`);
    if (https(settings[key]) && https(ui[key])) require(settings[key] === ui[key], `OpenAI ${key}: differs from submission config`);
  }
  require(ui.developerName === plugin.author?.name, 'OpenAI developerName: must match author.name');

  for (const field of ['composerIcon', 'logo']) {
    const path = ui[field];
    const bytes = relativePath(path) && entries.get(posix.normalize(path))?.bytes;
    require(bytes?.length > 0 && bytes.length <= 5 * 1024 * 1024, `OpenAI ${field}: include a package-relative image no larger than 5 MiB`);
    if (!bytes?.length) continue;
    let image;
    try {
      image = imageSize(bytes);
    } catch {
      // The finding below applies to unreadable artwork too.
    }
    require(image && ['png', 'jpg', 'webp', 'svg'].includes(image.type)
      && image.width === image.height && image.width >= 48,
    `OpenAI ${field}: use a square PNG, JPEG, WebP or SVG at least 48×48 pixels`);
  }

  const definitions = Object.values(documents.get('mcp.json')?.mcpServers ?? {});
  require(definitions.length === 1, 'mcp.json: exactly one MCP server is required');
  for (const server of definitions) {
    require(server?.type === 'streamable-http' && https(server.url) && server.url === config.mcp,
      'mcp.json: use the stable production Romify HTTPS MCP URL');
    const auth = server?.extensions?.['com.openai']?.auth;
    require(auth?.type === 'oauth' && auth.client?.mode === 'dcr', 'mcp.json: use OAuth with dynamic client registration');
    const inspectOAuthUrls = (value, path) => {
      if (!value || typeof value !== 'object') return;
      for (const [key, entry] of Object.entries(value)) {
        if (typeof entry === 'string' && (/url|uri|endpoint|issuer/i.test(key) || /^(?:https?:|\/\/)/i.test(entry))) {
          require(https(entry), `${path}.${key}: OAuth URLs must use HTTPS without credentials`);
        } else inspectOAuthUrls(entry, `${path}.${key}`);
      }
    };
    inspectOAuthUrls(auth, 'mcp.json OAuth');
  }
}

export function submissionFindings(records, target, config, settings = submission) {
  const findings = [];
  const require = (valid, message) => { if (!valid) findings.push(message); };
  const entries = new Map();
  const documents = new Map();
  const names = new Map();
  const files = records.filter(({ kind }) => kind === 'file');
  if (target === 'claude') require(files.length <= 512, 'Claude package: at most 512 files');
  for (const entry of records) {
    const { path, kind, bytes } = entry;
    require(!entries.has(path), `${path}: duplicate entry`);
    entries.set(path, entry);
    const parts = path.split('/');
    require(parts.every((part) => part && !/^[.]{1,2}$|[. ]$|[<>:"\\|?*\x00-\x1f\x7f]/.test(part)
      && !windowsDevice.test(part) && Buffer.byteLength(part) <= 255), `${path}: invalid Windows or macOS path`);
    let prefix = '';
    for (const part of parts) {
      prefix += '/' + part;
      const folded = prefix.normalize('NFKC').toLocaleLowerCase('en-US');
      require(!names.has(folded) || names.get(folded) === prefix, `${path}: collides with another path on case-insensitive filesystems`);
      names.set(folded, prefix);
    }
    require(!parts.some((part) => forbiddenEntry.test(part)), `${path}: system files and Git metadata are not allowed`);
    require(!parts.some((part) => /^\.env(?:\.|$)/i.test(part)), `${path}: private environment files are not allowed`);
    require(kind === 'file' || kind === 'directory', `${path}: ${kind} is not allowed`);
    if (target === 'claude') {
      require(!parts.some((part) => packageManager.test(part) || launcher.test(part)), `${path}: package manager files or launchers are not allowed`);
      require(parts[0] !== 'bin', `${path}: package launchers are not allowed`);
    } else {
      require(!parts.some((part) => /^(?:\.app\.json|hooks(?:\.json)?)$/i.test(part)), `${path}: hosted app references and lifecycle hooks are not allowed`);
    }
    if (kind !== 'file' || path === 'LICENSE' || path === 'NOTICE') continue;
    require(!/\.(?:zip|ico|pdf)$/i.test(path), `${path}: nested ZIP, ICO and PDF files are not allowed`);
    const text = bytes.toString('utf8');
    const isBinary = /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd]/.test(text);
    if (isBinary) {
      const imageOrFont = (() => {
        if (/\.(?:woff2?|otf|ttf|ttc)$/i.test(path)) {
          return bytes.length >= 4 && (fontSignature.test(bytes.toString('ascii', 0, 4)) || bytes.readUInt32BE(0) === 0x00010000);
        }
        try { return imageFormats.has(imageSize(bytes).type); } catch { return false; }
      })();
      require(imageOrFont, `${path}: unsupported binary file`);
      continue;
    }
    const isSvg = /\.svg$/i.test(path) && /^\s*(?:<\?xml[^>]+>\s*)?<svg[\s>]/i.test(text);
    if (target === 'claude') require(isSvg || bytes.length < 256 * 1024, `${path}: non-image and non-font files must be under 256 KiB`);
    require(!text.startsWith('version https://git-lfs.github.com/spec/v1'), `${path}: Git LFS pointers are not allowed`);
    require(!credentialText.test(text), `${path}: possible embedded credentials`);
    require(!/\.(?:min\.[^.]+|[cm]?js|py|sh|exe|dll|dylib|wasm)$/i.test(path), `${path}: executable or packed code is not allowed`);
    if (/\.json$/i.test(path)) {
      try {
        const value = JSON.parse(text);
        require(value && typeof value === 'object' && !Array.isArray(value), `${path}: expected a JSON object`);
        documents.set(path, value ?? {});
        inspectObject(value, path, require, target);
      } catch {
        require(false, `${path}: invalid JSON`);
      }
    }
    if (path.endsWith('/SKILL.md')) {
      const frontMatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
      try {
        const skill = frontMatter && parseYaml(frontMatter);
        require(isText(skill?.description), `${path}: YAML description must be a single text value`);
      } catch {
        require(false, `${path}: invalid YAML front matter`);
      }
    }
  }
  const manifestPath = target === 'claude' ? '.claude-plugin/plugin.json' : 'plugin.json';
  require(documents.has(manifestPath), `${manifestPath}: missing plugin manifest`);
  const plugin = documents.get(manifestPath) ?? {};
  require(plugin.name === config.name, `${manifestPath}: keep the permanent plugin name ${config.name}`);
  const displayName = target === 'claude' ? plugin.displayName : plugin.extensions?.['com.openai']?.interface?.displayName;
  for (const [field, value] of [['name', plugin.name], ['displayName', displayName], ['author.name', plugin.author?.name]]) {
    require(typeof value === 'string' && !reservedName.test(value.trim()), `${manifestPath}: ${field} must not imply official endorsement`);
  }
  require(isText(settings.publisher), 'publisher needs a value from Romify (verified publisher name)');
  require(isText(plugin.author?.name) && /^[\x20-\x7e]+$/.test(plugin.author.name), `${manifestPath}: author.name must be visible ASCII`);
  if (isText(settings.publisher)) require(plugin.author?.name === settings.publisher, `${manifestPath}: author.name differs from verified publisher config`);
  require(plugin.license === 'Apache-2.0', `${manifestPath}: license must be Apache-2.0`);
  const license = entries.get('LICENSE')?.bytes;
  require(license && createHash('sha256').update(license).digest('hex') === apacheChecksum, 'LICENSE: include the unmodified Apache License 2.0 text');
  require(entries.get('NOTICE')?.bytes?.equals(notice), 'NOTICE: include the repository NOTICE unchanged');

  if (target === 'claude') inspectClaude(entries, documents, settings, require, config);
  else inspectOpenai(entries, documents, settings, require, config);
  return findings;
}

export async function checkSubmission(config, settings = submission) {
  const records = config.target === 'claude'
    ? await directoryEntries(targetDir('claude'))
    : zipEntries(await readFile(archivePath(config, 'openai')));
  return submissionFindings(records, config.target, config, settings);
}

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { target: { type: 'string' } });
  if (!['claude', 'openai'].includes(config.target)) {
    throw new Error('Usage: npm run validate:submission -- --target <claude|openai>');
  }
  if (config.hub !== productionHub) {
    throw new Error(`Switch the Hub to ${productionHub} in config/environments.json and rebuild before validating for public submission.`);
  }
  const findings = await checkSubmission(config);
  for (const finding of findings) console.error(`- ${finding}`);
  if (findings.length) throw new Error(`${config.target} submission: ${findings.length} finding(s)`);
  console.log(`Validated the public prod ${config.target} package offline.`);
});
