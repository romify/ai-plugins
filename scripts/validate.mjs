import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import AjvDraft04 from 'ajv-draft-04';
import addFormats from 'ajv-formats';
import { unzipSync } from 'fflate';
import { PNG } from 'pngjs';
import { filesUnder } from './build.mjs';
import {
  archivePath, archiveTargets, catalogs, catalogSource, connection, entrypoint, guidance, hasCommand, marketName, meta, options, platforms, readJson,
  root, run, statIfPresent, submission, targetDir, targets, version,
} from './common.mjs';

const validators = [Ajv2020, AjvDraft04].map((Ajv) => addFormats(new Ajv({ allErrors: true, strict: false })));
const [modern, legacy] = validators;
const canonical = Object.fromEntries(await Promise.all(Object.keys(platforms.schemas).map(async (name) => {
  const schema = await readJson(join(root, 'schemas', `${name}.json`));
  const validator = schema.$schema.includes('draft-04') ? legacy : modern;
  return [name, validator.compile(schema)];
})));

const text = { type: 'string', minLength: 1 };
const url = { type: 'string', format: 'uri' };
const oneOf = (values) => ({ enum: values });
const shape = (properties, exact = false) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: !exact,
});
const identity = { name: { type: 'string', pattern: '^[a-z][a-z0-9-]+$' }, version: text, description: text };
const servers = (server) => shape({
  mcpServers: { type: 'object', additionalProperties: server, minProperties: 1, maxProperties: 1 },
});
const schemas = {
  claude: modern.compile(shape({ ...identity, displayName: text, author: shape({ name: text }), license: text, icon: text })),
  claudeMcp: modern.compile(servers(shape({ type: oneOf(['http']), url }, true))),
  geminiCli: modern.compile({
    allOf: [
      shape({ ...identity, contextFileName: oneOf(['GEMINI.md']) }),
      servers(shape({ httpUrl: url, oauth: shape({ enabled: { const: true } }, true) }, true)),
    ],
  }),
  geminiApp: modern.compile(shape({ ...identity, displayName: text, longDescription: text, homepage: url, support: url, privacy: url, terms: url, logo: text }, true)),
  geminiRegistration: modern.compile(shape({
    serverUrl: url, authorizationMetadataUrl: url,
    redirectAllowlist: { type: 'array', items: url, minItems: 6, maxItems: 6, uniqueItems: true },
  }, true)),
  geminiEnterprise: modern.compile(shape({
    ...identity, displayName: text, longDescription: text, transport: oneOf(['streamable-http']),
    serverUrl: url, authorizationUrl: url, tokenUrl: url, redirectUri: url,
    scopes: { type: 'array', minItems: 1, uniqueItems: true, items: text },
  }, true)),
};

const banned = /\b(?:MCP|OAuth|scopes?|tokens?|API|endpoints?|JSON|schemas?|ETags?|UUIDs?|payloads?)\b/i;
const secretField = /^(?:clientsecret|accesstoken|refreshtoken|idtoken|token|apikey|authorization|password|privatekey|secret|credentials)$/i;

export function checkCopy(value, label) {
  const term = value.match(banned)?.[0];
  if (term) throw new Error(`${label} contains technical wording: ${term}`);
}

function checkStarters(prompts, label) {
  const expected = meta.prompts.map(([, text]) => text);
  assert.equal(expected.length, 3, 'Exactly three starter prompts are required');
  assert.equal(new Set(expected.map((text) => text.normalize('NFKC').trim().replace(/\s+/g, ' '))).size, 3, 'Starter prompts must be unique');
  for (const text of expected) {
    assert(text.trim() && [...text].length <= 128 && !/[\r\n@]/.test(text), `Invalid starter prompt: ${text}`);
    checkCopy(text, label);
  }
  assert.deepEqual(prompts, expected, `${label}: starter prompts must match shared metadata`);
}

export function checkOnboardingCopy(value, label) {
  checkCopy(value, label);
  const term = value.match(/\b(?:IDs?|parameters?|workflows?|cards?|previews?|flowId|eventId)\b|\b[A-Z][A-Z0-9]+_[A-Z0-9_]+\b/)?.[0];
  if (term) throw new Error(`${label} contains technical wording: ${term}`);
}

function checkJson(value, label) {
  if (!value || typeof value !== 'object') return;
  for (const [key, item] of Object.entries(value)) {
    if (secretField.test(key.replace(/[^a-z]/gi, ''))) throw new Error(`${label}: secret-like field "${key}"`);
    checkJson(item, label);
  }
}

export function checkText(contents, label, config, target) {
  if (/romify:admin\b/i.test(contents)) throw new Error(`${label}: internal Romify permission is not allowed`);
  if (/-----BEGIN [^-]*PRIVATE KEY-----|\b(?:Bearer\s+[A-Za-z0-9._-]{16,}|eyJ[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,})\b|(?:^|[\s"'])\b(?:client[_-]?secret|api[_-]?key|access[_-]?token|refresh[_-]?token|password)\s*[:=]/im.test(contents)) {
    throw new Error(`${label}: secret-like value or field`);
  }
  const allowed = new Set(Object.values(platforms.schemas));
  allowed.add(meta.support);
  allowed.add(meta.repository);
  for (const [key, value] of Object.entries(submission)) if (key.endsWith('URL')) allowed.add(value);
  if (target === 'gemini-app') {
    allowed.add(platforms.svgNamespace);
    allowed.add('http://c2pa.org/manifest');
    for (const origin of platforms.geminiAppRedirectOrigins) for (const route of ['r', 'a']) allowed.add(`${origin}/${route}/*`);
  }
  if (target === 'gemini-enterprise') allowed.add(platforms.geminiEnterpriseRedirect);
  if (target === 'copilot-m365') allowed.add(platforms.m365Redirect);
  for (const match of contents.matchAll(/https?:\/\/[^\s"'`<>()[\]]+/gi)) {
    const value = match[0].replace(/[.,;]+$/, '');
    const parsed = new URL(value);
    if (parsed.username || parsed.password || (parsed.origin !== config.hub && !allowed.has(value))) {
      throw new Error(`${label}: unexpected URL ${parsed.origin}`);
    }
  }
}

function checkDisplayFields(value, label, property = '') {
  if (typeof value === 'string') {
    const { displayName } = connection;
    if (['name', 'name_for_human', 'displayName'].includes(property) && value === displayName) return;
    if (property === 'description' && value.startsWith(`${displayName}: `)) {
      checkCopy(value.slice(displayName.length + 2), label);
      return;
    }
    if (/^(?:name(?:_for_human)?|displayName|title|text|instructions|defaultPrompt|.*description(?:_for_(?:human|model))?)$/i.test(property)) {
      checkCopy(value, label);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => checkDisplayFields(item, label, property));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) checkDisplayFields(item, `${label}.${key}`, key);
  }
}

function validateSchema(schema, value, label) {
  if (!schema(value)) throw new Error(`${label}: ${schema.errors.map(({ instancePath, message }) => `${instancePath || '/'} ${message}`).join('; ')}`);
}

export const validatePortablePlugin = (value) => validateSchema(canonical['portable-plugin'], value, 'plugin.json');

function checkServers(manifest, config, field = 'url') {
  assert(manifest?.mcpServers, 'Missing connection manifest or server map');
  const { mcpServers } = manifest;
  assert.deepEqual(Object.keys(mcpServers), [config.name], 'Wrong server identity');
  assert.equal(mcpServers[config.name][field], config.mcp, 'Wrong connection URL');
  return mcpServers[config.name];
}

async function validateTarget(config, target) {
  const dir = targetDir(target);
  const files = await filesUnder(dir);
  const manifests = new Map();
  const packageFiles = new Map();
  for (const file of files) {
    const path = relative(dir, file);
    assert(!path.split('/').some((part) => /^\.env(?:\.|$)/.test(part)), `${path}: environment file is not allowed`);
    const bytes = await readFile(file);
    assert(!path.endsWith('.zip'), `${path}: put archives outside the plugin directory`);
    packageFiles.set(path, bytes);
    if (path === 'LICENSE' || path === 'NOTICE') {
      assert(bytes.equals(await readFile(join(root, path))), `${path}: differs from repository copy`);
      continue;
    }
    if (path.endsWith('.png')) continue;
    const contents = bytes.toString('utf8');
    checkText(contents, `${target}/${path}`, config, target);
    if (path.endsWith('.json')) {
      const value = JSON.parse(contents);
      checkJson(value, path);
      checkDisplayFields(value, path);
      manifests.set(path, value);
    }
    if (path.endsWith('/SKILL.md')) {
      const frontmatter = contents.match(/^---\nname: ([a-z-]+)\ndescription: ([^\n]+)\nmetadata:\n  version: "([^"\n]+)"\n---\n/);
      assert.equal(frontmatter?.[1], path.split('/')[1], `${path}: mismatched skill name`);
      assert.equal(frontmatter[3], version, `${path}: mismatched skill version`);
      checkCopy(frontmatter[2], path);
      assert.ok(JSON.parse(frontmatter[2]).length <= 300, `${path}: description exceeds 300 characters`);
      if (frontmatter[1] === 'romify-onboarding')
        checkOnboardingCopy(contents.slice(frontmatter[0].length), path);
    }
  }

  function manifest(path, schema) {
    const value = manifests.get(path);
    validateSchema(schema, value, `${target}/${path}`);
    return value;
  }
  const checkIdentity = (value) => {
    assert.equal(value.name, config.name, 'Wrong plugin identity');
    assert.equal(value.version, version, 'Wrong version');
  };
  const checkSkills = () => {
    for (const { name } of guidance.skills) assert(packageFiles.has(`skills/${name}/SKILL.md`), `Missing skill ${name}`);
  };
  const checkStarterExamples = (path) => {
    const examples = packageFiles.get(path)?.toString().match(/(?:^|\n)## Try asking\n\n((?:- [^\n]+\n)+)/)?.[1];
    checkStarters(examples?.trimEnd().split('\n').map((line) => line.slice(2)), `${target}/${path}`);
  };

  switch (target) {
    case 'openai':
    case 'github-copilot': {
      const plugin = manifest('plugin.json', canonical['portable-plugin']);
      const mcp = manifests.get('mcp.json');
      const server = checkServers(mcp, config);
      if (target === 'openai') {
        // OpenAI documents per-server extensions that the portable 1.0 schema doesn't define.
        const { extensions, ...portable } = server;
        validateSchema(canonical['portable-mcp'], { ...mcp, mcpServers: { [config.name]: portable } }, 'OpenAI portable MCP fields');
        assert.deepEqual(extensions, { 'com.openai': { auth: { type: 'oauth', client: { mode: 'dcr' } } } });
      } else {
        validateSchema(canonical['portable-mcp'], mcp, 'GitHub Copilot MCP manifest');
      }
      checkIdentity(plugin);
      checkSkills();
      assert.equal(server.type, 'streamable-http');
      if (target === 'openai') {
        const { interface: ui } = plugin.extensions['com.openai'];
        assert.equal(ui.displayName, config.displayName);
        checkStarters(ui.defaultPrompt, 'OpenAI');
        for (const path of [ui.composerIcon, ui.logo]) assert(packageFiles.has(path.slice(2)), `Missing artwork ${path}`);
        const codexDir = join(root, catalogSource(target));
        const codexFiles = new Set(await filesUnder(codexDir));
        const load = async (path) => {
          const contents = await readFile(join(codexDir, path), 'utf8');
          checkText(contents, path, config, target);
          const value = JSON.parse(contents);
          checkJson(value, path);
          checkDisplayFields(value, path);
          return value;
        };
        assert(!codexFiles.has(join(codexDir, 'plugin.json')), 'A portable root manifest hides the Codex compatibility configuration');
        const codex = await load('.codex-plugin/plugin.json');
        checkIdentity(codex);
        assert.deepEqual(codex.interface, ui);
        assert.equal(codex.skills, './skills/');
        assert.equal(codex.mcpServers, './.mcp.json');
        assert.deepEqual(checkServers(await load('.mcp.json'), config), { url: config.mcp });
        for (const [path, bytes] of packageFiles) {
          if (path === 'plugin.json' || path === 'mcp.json') continue;
          assert(bytes.equals(await readFile(join(codexDir, path))), `Codex ${path} differs from the portable package`);
        }
        assert.equal(codexFiles.size, packageFiles.size, 'Unexpected files in the Codex compatibility package');
      } else {
        checkStarterExamples('com.github.copilot/README.md');
      }
      break;
    }
    case 'claude': {
      const plugin = manifest('.claude-plugin/plugin.json', schemas.claude);
      checkIdentity(plugin);
      assert.equal(plugin.displayName, config.displayName);
      const icon = packageFiles.get(plugin.icon.slice(2));
      assert(icon?.length < 2_000_000, 'Missing Claude icon or icon is too large');
      const { width, height } = PNG.sync.read(icon);
      assert(width === height && width >= 512 && width <= 2048, 'Claude icon must be square and between 512 and 2,048 pixels');
      checkServers(manifest('.mcp.json', schemas.claudeMcp), config);
      checkSkills();
      assert(!(await statIfPresent(stat, join(dir, 'bin'))), 'Claude packages cannot contain a top-level bin directory');
      const readme = packageFiles.get('README.md')?.toString() ?? '';
      checkStarterExamples('README.md');
      assert(readme.trim().split(/\s+/).length >= 40, 'Claude README must have at least 40 words');
      assert(readme.startsWith(`# ${config.displayName}\n`), 'Wrong Claude README title');
      checkCopy(readme.slice(readme.indexOf('\n')).replace(/https?:\/\/[^\s)]+/g, ''), 'Claude README');
      break;
    }
    case 'gemini-cli': {
      const extension = manifest('gemini-extension.json', schemas.geminiCli);
      checkIdentity(extension);
      checkServers(extension, config, 'httpUrl');
      checkSkills();
      checkStarterExamples('README.md');
      checkCopy(packageFiles.get('GEMINI.md').toString(), 'Gemini context');
      assert.deepEqual(await readJson(join(root, 'gemini-extension.json')), {
        ...extension, contextFileName: `dist/${target}/${extension.contextFileName}`,
      }, 'GitHub Gemini extension manifest differs from the local package');
      for (const { name } of guidance.skills) {
        const path = `skills/${name}/SKILL.md`;
        assert(packageFiles.get(path).equals(await readFile(join(root, path))), `GitHub Gemini skill differs: ${name}`);
      }
      break;
    }
    case 'copilot-m365': {
      const app = manifests.get('manifest.json');
      assert.equal(app.id, '${{TEAMS_APP_ID}}', 'App ID must be assigned during tenant provisioning');
      validateSchema(canonical['m365-app'], { ...app, id: '8de659c1-23eb-4d6e-9407-1fc1f2c3a3f8' }, 'Microsoft 365 source app manifest');
      checkCopy(app.description.short, 'Microsoft 365 short description');
      checkCopy(app.description.full, 'Microsoft 365 long description');
      assert.equal(app.name.short, config.displayName);
      const agent = manifest(app.copilotAgents.declarativeAgents[0].file, canonical['m365-agent']);
      assert.equal(agent.name, config.displayName);
      checkStarters(agent.conversation_starters?.map(({ text }) => text), 'Microsoft 365 Copilot');
      assert.deepEqual(agent.conversation_starters.map(({ title }) => title), meta.prompts.map(([title]) => title));
      assert(agent.instructions.length <= 8000, 'Microsoft 365 agent instructions exceed 8,000 characters');
      const action = manifest(agent.actions[0].file, canonical['m365-action']);
      assert.deepEqual(action.runtimes, [{ type: 'RemoteMCPServer', auth: { type: 'OAuthPluginVault', reference_id: '${{ROMIFY_AUTH_CONFIG_ID}}' }, spec: { url: config.mcp } }]);
      assert(!action.functions, 'Microsoft must discover tools dynamically');
      for (const [kind, size] of [['color', 192], ['outline', 32]]) {
        const { width, height } = PNG.sync.read(packageFiles.get(app.icons[kind]));
        assert.deepEqual([width, height], [size, size]);
      }
      break;
    }
    case 'gemini-app': {
      const listing = manifest('listing.json', schemas.geminiApp);
      checkIdentity(listing);
      assert.equal(listing.displayName, config.displayName);
      checkStarterExamples('starter-prompts.md');
      const registration = manifest('registration.json', schemas.geminiRegistration);
      assert.equal(registration.serverUrl, config.mcp);
      assert.deepEqual(registration.redirectAllowlist, platforms.geminiAppRedirectOrigins.flatMap((origin) => [`${origin}/r/*`, `${origin}/a/*`]));
      assert.match(packageFiles.get('logo.svg').toString(), /\bwidth="500" height="500"/);
      break;
    }
    case 'gemini-enterprise': {
      const connector = manifest('connector.json', schemas.geminiEnterprise);
      checkIdentity(connector);
      assert.equal(connector.displayName, config.displayName);
      checkStarterExamples('starter-prompts.md');
      assert.equal(connector.serverUrl, config.mcp);
      assert.equal(connector.redirectUri, platforms.geminiEnterpriseRedirect);
      break;
    }
  }
  for (const path of ['LICENSE', 'NOTICE']) assert(packageFiles.has(path), `Missing ${path}`);
  if (archiveTargets.includes(target)) {
    const archive = unzipSync(await readFile(archivePath(config, target)));
    assert.deepEqual(Object.keys(archive).sort(), [...packageFiles.keys()].sort(), 'Archive must contain only the package files at its root');
    for (const [path, bytes] of packageFiles) assert(bytes.equals(archive[path]), `${path}: archive contents mismatch`);
  }
  if (Object.hasOwn(catalogs, target)) {
    const catalog = await readJson(join(root, catalogs[target]));
    assert.equal(catalog.name, marketName(target));
    if (target === 'openai') assert.equal(catalog.interface.displayName, config.displayName);
    assert.deepEqual(catalog.plugins.map(({ name }) => name), [config.name]);
    checkJson(catalog, catalogs[target]);
    checkDisplayFields(catalog, catalogs[target]);
    const [{ source }] = catalog.plugins;
    assert.equal(typeof source === 'string' ? source : source.path, catalogSource(target));
  }
  console.log(`Validated ${config.name} for ${target} offline`);
}

export async function validate(config, selected = targets, { clients = true } = {}) {
  const readme = await readFile(join(root, 'README.md'), 'utf8');
  const userCopy = readme.match(/<!-- event-team:start -->([\s\S]+?)<!-- event-team:end -->/)?.[1];
  assert(userCopy, 'Missing event-team section in README');
  checkCopy(userCopy.replace(/https?:\/\/[^\s)]+/g, ''), 'README event-team section');
  for (const target of selected) {
    await validateTarget(config, target);
    if (clients && target === 'claude' && hasCommand('claude')) run('claude', ['plugin', 'validate', targetDir(target)]);
  }
}

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { target: { type: 'string' }, offline: { type: 'boolean' } });
  await validate(config, config.target ? [config.target] : targets, { clients: !config.offline });
});
