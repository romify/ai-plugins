import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PNG } from 'pngjs';
import { packageFiles } from '../scripts/build.mjs';
import { options, productionHub, submission } from '../scripts/common.mjs';
import { submissionFindings } from '../scripts/validate-submission.mjs';

const config = { ...options([]), hub: productionHub, mcp: `${productionHub}/mcp` };
const complete = {
  ...submission,
  publisher: 'Example Publisher',
  termsOfServiceURL: 'https://example.test/terms',
};
const manifestPath = (target) => target === 'claude' ? '.claude-plugin/plugin.json' : 'plugin.json';
const put = (files, path, bytes) => files.set(path, Buffer.from(bytes));
const jsonEdit = (path, edit) => (files) => {
  const value = JSON.parse(files.get(path));
  edit(value);
  put(files, path, JSON.stringify(value));
};
const claude = (edit) => jsonEdit(manifestPath('claude'), edit);
const openai = (edit) => jsonEdit(manifestPath('openai'), edit);
const ui = (edit) => openai((manifest) => edit(manifest.extensions['com.openai'].interface));
const connection = (target, edit) => jsonEdit(target === 'claude' ? '.mcp.json' : 'mcp.json',
  (document) => edit(document.mcpServers[config.name], document.mcpServers));
const skill = 'skills/romify/SKILL.md';
const composerIcon = 'assets/icon.png';
const png = (width, height) => PNG.sync.write(new PNG({ width, height }));

function fixture(target, settings) {
  const files = new Map(Object.entries(packageFiles(target, config)).map(([name, content]) => [name, Buffer.from(content)]));
  if (settings) {
    jsonEdit(manifestPath(target), (manifest) => { manifest.author.name = settings.publisher; })(files);
    if (target === 'openai') {
      ui((value) => {
        const { publisher, ...links } = settings;
        Object.assign(value, links, { developerName: publisher });
      })(files);
    }
  }
  return files;
}

function findings(files, target, settings = complete, extra = []) {
  const records = new Map();
  for (const [path, bytes] of files) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) {
      const dir = parts.slice(0, i).join('/');
      records.set(dir, { path: dir, kind: 'directory' });
    }
    records.set(path, { path, kind: 'file', bytes });
  }
  return submissionFindings([...records.values(), ...extra], target, config, settings);
}

for (const target of ['claude', 'openai']) {
  test(`prod ${target} generation passes every configured submission requirement`, () => {
    const expected = [];
    if (!submission.publisher) expected.push('publisher needs a value from Romify (verified publisher name)');
    const urls = target === 'openai'
      ? ['websiteURL', 'supportURL', 'privacyPolicyURL', 'termsOfServiceURL'] : ['supportURL'];
    for (const key of urls) if (!submission[key]) expected.push(`${key} needs a value from Romify (HTTPS)`);
    assert.deepEqual(findings(fixture(target), target, submission).sort(), expected.sort());
  });

  test(`${target} complete package fixture passes`, () => {
    assert.deepEqual(findings(fixture(target, complete), target), []);
  });

  const common = [
    ['manifest missing', (f) => f.delete(manifestPath(target)), /missing plugin manifest/],
    ['reserved name', jsonEdit(manifestPath(target), (m) => { m.name = 'official'; }), /official endorsement/],
    ['permanent name', jsonEdit(manifestPath(target), (m) => { m.name = 'romify-changed'; }), /permanent plugin name/],
    ['publisher ASCII', jsonEdit(manifestPath(target), (m) => { m.author.name = 'Rоmify'; }), /author.name must be visible ASCII/],
    ['publisher mismatch', jsonEdit(manifestPath(target), (m) => { m.author.name = 'Other Publisher'; }), /author.name differs/],
    ['manifest license', jsonEdit(manifestPath(target), (m) => { m.license = 'MIT'; }), /license must be Apache-2.0/],
    ['nested archive', (f) => put(f, 'package.zip', 'not a ZIP'), /nested ZIP/],
    ['compiled code', (f) => put(f, 'bundle.min.js', 'console.log(1);'), /packed code/],
    ['private environment file', (f) => put(f, '.env', 'sample=value'), /environment files/],
    ['private credentials', (f) => put(f, 'notes.md', 'reviewer_password: example-fixture'), /embedded credentials/],
    ['unmodified license', (f) => put(f, 'LICENSE', 'Apache-2.0'), /unmodified Apache/],
    ['missing license', (f) => f.delete('LICENSE'), /unmodified Apache/],
    ['missing notice', (f) => f.delete('NOTICE'), /repository NOTICE/],
  ];
  const claudeCases = [
    ['invalid name', claude((m) => { m.name = '-ROMIFY'; }), /name must be lowercase/],
    ['long name', claude((m) => { m.name = 'r'.repeat(65); }), /name must be lowercase/],
    ...['description', 'version', 'repository'].map((field) =>
      [`missing ${field}`, claude((m) => { delete m[field]; }), new RegExp(`${field} is required`)]),
    ['missing author', claude((m) => { delete m.author; }), /author.name must be visible ASCII/],
    ['insecure homepage', claude((m) => { m.homepage = 'http://example.test'; }), /homepage must be an absolute HTTPS/],
    ['invisible display name', claude((m) => { m.displayName = 'Romify\u200b'; }), /displayName must use visible ASCII/],
    ['code does not count', (f) => put(f, 'README.md', 'Short.\n\n```txt\n' + 'word '.repeat(60) + '\n```\n'), /40 words outside code blocks/],
    ['relative prefix', claude((m) => { m.agents = 'agents'; }), /must start with/],
    ['path traversal', claude((m) => { m.agents = './agents/../../outside'; }), /stay inside/],
    ['component missing', claude((m) => { m.commands = ['./missing.md']; }), /missing component/],
    ['wrong MCP type', connection('claude', (s) => { s.type = 'sse'; }), /use type http/],
    ['wrong MCP URL', connection('claude', (s) => { s.url = '/mcp'; }), /absolute HTTPS URL/],
    ['URL credentials', connection('claude', (s) => { s.url = 'https://username:fixture@example.test'; }), /without credentials/],
    ['headers', connection('claude', (s) => { s.headers = { Custom: 'sample' }; }), /custom headers/],
    ['YAML syntax', (f) => put(f, skill, '---\ndescription: [unterminated\n---\n'), /invalid YAML/],
    ['description is text', (f) => put(f, skill, '---\ndescription: [not, text]\n---\n'), /single text value/],
    ...['.DS_Store', 'Thumbs.db', 'desktop.ini', '__MACOSX/foo', '.git', '.gitmodules'].map((path) =>
      [path, (f) => put(f, path, 'text'), /system files and Git metadata/]),
    ['LFS pointer', (f) => put(f, 'image.png', 'version https://git-lfs.github.com/spec/v1\n'), /Git LFS pointers/],
    ['cross-platform filename', (f) => put(f, 'folder/CON.md', 'text'), /invalid Windows or macOS path/],
    ['case collision', (f) => put(f, 'ASSETS/OTHER.md', 'text'), /case-insensitive filesystems/],
    ['file size', (f) => put(f, 'long.md', 'x'.repeat(256 * 1024)), /under 256 KiB/],
    ['file count', (f) => { for (let i = 0; i < 512; i++) put(f, `file-${i}.md`, 'text'); }, /at most 512 files/],
    ['binary type', (f) => put(f, 'binary.dat', Buffer.from([0, 2, 255])), /unsupported binary/],
    ['ico', (f) => put(f, 'test.ico', 'text'), /ICO/],
    ['pdf', (f) => put(f, 'test.pdf', 'text'), /PDF/],
    ['launcher', connection('claude', (s) => { s.command = '/usr/bin/npx example'; }), /package launchers/],
    ['manager config', (f) => put(f, '.npmrc', 'text'), /package manager files/],
  ];
  const openaiCases = [
    ['vendored schema', openai((m) => { m.additionalField = true; }), /additional properties/],
    ...[['displayName', 31], ['shortDescription', 31], ['longDescription', 4001]].map(([field, length]) =>
      [`bound for ${field}`, ui((m) => { m[field] = 'x'.repeat(length); }), new RegExp(`OpenAI ${field}`)]),
    ['prompt count', ui((m) => { m.defaultPrompt = ['a', 'b', 'c', 'd']; }), /at most 3 prompts/],
    ['prompt length', ui((m) => { m.defaultPrompt = ['x'.repeat(129)]; }), /128 characters/],
    ...Object.keys(complete).filter((key) => key.endsWith('URL')).flatMap((field) => [
      [`missing ${field}`, ui((m) => { delete m[field]; }), new RegExp(`${field} needs a value from Romify`)],
      [`HTTPS for ${field}`, ui((m) => { m[field] = 'http://example.test'; }), new RegExp(`${field} needs a value from Romify`)],
    ]),
    ['missing icon', (f) => f.delete(composerIcon), /package-relative image/],
    ['rectangular icon', (f) => put(f, composerIcon, png(48, 49)), /square PNG/],
    ['tiny icon', (f) => put(f, composerIcon, png(47, 47)), /48×48/],
    ['oversized icon', (f) => put(f, composerIcon, Buffer.alloc(5 * 1024 * 1024 + 1)), /no larger than 5 MiB/],
    ['unreadable icon', (f) => put(f, composerIcon, 'not an image'), /square PNG/],
    ['extra MCP server', connection('openai', (s, servers) => { servers.extra = s; }), /exactly one MCP server/],
    ['unstable MCP URL', connection('openai', (s) => { s.url = 'https://localhost/mcp'; }), /stable production Romify HTTPS/],
    ['non-OAuth', connection('openai', (s) => { s.extensions['com.openai'].auth.type = 'none'; }), /use OAuth/],
    ['non-DCR', connection('openai', (s) => { s.extensions['com.openai'].auth.client.mode = 'static'; }), /dynamic client registration/],
    ['OAuth URL', connection('openai', (s) => { s.extensions['com.openai'].auth.tokenURL = 'http://example.test'; }), /OAuth URLs must use HTTPS/],
    ['API key', connection('openai', (s) => { s.apiKey = 'test-fixture'; }), /credentials must not be included/],
    ['bearer token', (f) => put(f, 'notes.md', 'Bearer synthetic_token_for_fixture_only'), /embedded credentials/],
    ['headers', connection('openai', (s) => { s.headers = { Custom: 'sample' }; }), /custom headers/],
    ['lifecycle hooks', openai((m) => { m.extensions['com.openai'].hooks = {}; }), /lifecycle hooks/],
    ['hosted reference', openai((m) => { m.extensions['com.openai'].apps = './.app.json'; }), /hosted app references/],
  ];
  for (const [name, edit, expected] of [...common, ...(target === 'claude' ? claudeCases : openaiCases)]) {
    test(`${target} rejects ${name}`, () => {
      const files = fixture(target, complete);
      edit(files);
      assert.match(findings(files, target).join('\n'), expected);
    });
  }
}
test('Claude rejects symlinks without following them', () => {
  assert.match(findings(fixture('claude', complete), 'claude', complete,
    [{ path: 'outside.md', kind: 'symlink' }]).join('\n'), /symlink is not allowed/);
});
