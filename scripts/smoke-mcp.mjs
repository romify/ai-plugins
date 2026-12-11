import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { lstat, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { auth, discoverOAuthServerInfo } from '@modelcontextprotocol/sdk/client/auth.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { ListToolsResultSchema, ToolSchema } from '@modelcontextprotocol/sdk/types.js';
import { entrypoint, guidance, options, statIfPresent } from './common.mjs';

const loopback = '127.0.0.1';
const port = 53683;
const callback = '/callback';
const redirectUrl = `http://${loopback}:${port}${callback}`;
const smokeScope = 'romify:account romify:external romify:read romify:write';
const toolsWithExtensions = ListToolsResultSchema.extend({ tools: ToolSchema.passthrough().array() });

async function cacheFor(config) {
  const dir = join(homedir(), '.romify-plugin-smoke');
  const file = join(dir, `${new URL(config.hub).hostname}.json`);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const dirStat = await lstat(dir);
  if (!dirStat.isDirectory() || dirStat.mode & 0o077) throw new Error(`Expected a private cache directory: ${dir}`);
  const stat = await statIfPresent(lstat, file);
  if (stat && (!stat.isFile() || stat.mode & 0o077)) throw new Error(`Expected a private cache file: ${file}`);
  const existing = stat ? JSON.parse(await readFile(file, 'utf8')) : {};
  const data = existing.server === config.mcp && existing.redirectUrl === redirectUrl ? existing : { server: config.mcp, redirectUrl };
  return {
    data,
    save: async () => {
      const temp = `${file}.${randomBytes(8).toString('hex')}`;
      try {
        await writeFile(temp, JSON.stringify(data), { mode: 0o600, flag: 'wx' });
        await rename(temp, file);
      } finally {
        await rm(temp, { force: true });
      }
    },
  };
}

async function openBrowser(url) {
  const command = { darwin: 'open', linux: 'xdg-open' }[process.platform];
  if (!command) throw new Error(`No browser launcher for ${process.platform}; run the smoke test on macOS or Linux.`);
  const child = spawn(command, [url.href], { stdio: 'ignore' });
  const [code] = await once(child, 'exit');
  if (code !== 0) throw new Error(`Could not open the browser (${command} exit ${code}).`);
}

async function connect(config, client, verifyRefresh) {
  const { data, save } = await cacheFor(config);
  const fetchFn = (url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(15_000) });
  const discovery = await discoverOAuthServerInfo(config.mcp, { fetchFn });
  const { authorizationServerUrl, authorizationServerMetadata, resourceMetadata } = discovery;
  if (resourceMetadata?.resource !== config.mcp || !authorizationServerMetadata?.registration_endpoint
      || !authorizationServerMetadata.code_challenge_methods_supported?.includes('S256')) {
    throw new Error('Romify discovery did not advertise the expected resource, DCR and PKCE S256.');
  }
  for (const endpoint of [authorizationServerUrl, authorizationServerMetadata.issuer, authorizationServerMetadata.authorization_endpoint,
    authorizationServerMetadata.registration_endpoint, authorizationServerMetadata.token_endpoint]) {
    if (new URL(endpoint).origin !== config.hub) throw new Error('Romify advertised an OAuth URL outside the selected Hub.');
  }
  let verifier;
  let authorizationUrl;
  const state = randomBytes(32).toString('base64url');
  const provider = {
    redirectUrl,
    clientMetadata: {
      client_name: 'Romify plugin smoke test',
      redirect_uris: [redirectUrl],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      scope: smokeScope,
    },
    state: () => state,
    clientInformation: () => data.client,
    tokens: () => data.tokens,
    saveClientInformation: async (clientInfo) => { data.client = clientInfo; await save(); },
    saveTokens: async (tokens) => {
      if (tokens.scope && tokens.scope.split(/\s+/).sort().join(' ') !== smokeScope) throw new Error('Romify granted unexpected smoke-test permissions.');
      data.tokens = tokens;
      data.expires = Date.now() + (tokens.expires_in ?? 0) * 1000;
      await save();
    },
    discoveryState: () => discovery,
    saveCodeVerifier: (value) => { verifier = value; },
    codeVerifier: () => verifier,
    redirectToAuthorization: (url) => { authorizationUrl = url; },
    invalidateCredentials: async (what) => {
      if (what === 'all' || what === 'client') delete data.client;
      if (what === 'all' || what === 'tokens') delete data.tokens;
      if (what === 'all' || what === 'verifier') verifier = undefined;
      await save();
    },
  };
  const useToken = () => client.connect(new StreamableHTTPClientTransport(new URL(config.mcp), {
    requestInit: { headers: { Authorization: `Bearer ${data.tokens.access_token}` } },
  }));
  if (data.tokens?.scope?.split(/\s+/).sort().join(' ') !== smokeScope) {
    delete data.tokens;
    delete data.client;
    await save();
  }
  if (!verifyRefresh && data.tokens?.issuer === authorizationServerUrl && data.expires > Date.now() + 60_000) return useToken();
  const authOptions = { serverUrl: config.mcp, scope: smokeScope, fetchFn };
  if (await auth(provider, authOptions) === 'AUTHORIZED') {
    if (verifyRefresh) console.log('PASS: refreshed the existing OAuth authorization.');
    return useToken();
  }
  if (verifyRefresh) throw new Error('No refreshable authorization. Sign in with the smoke test, then retry --verify-refresh.');

  const issuer = authorizationServerMetadata?.issuer ?? authorizationServerUrl;
  let complete;
  const response = new Promise((resolve) => { complete = resolve; });
  const server = createServer((req, res) => {
    const url = new URL(req.url, redirectUrl);
    if (req.method !== 'GET' || url.pathname !== callback || url.searchParams.get('state') !== state) {
      res.writeHead(400).end('Invalid Romify sign-in callback.');
      return;
    }
    const receivedIssuer = url.searchParams.get('iss');
    const code = url.searchParams.get('code');
    if ((receivedIssuer || authorizationServerMetadata?.authorization_response_iss_parameter_supported) && receivedIssuer !== issuer) {
      res.writeHead(400).end('Romify returned an unexpected sign-in issuer.');
      complete({ error: 'OAuth callback did not match the advertised issuer.' });
      return;
    }
    if (!code || url.searchParams.has('error')) {
      res.writeHead(400).end('Romify sign-in did not complete.');
      complete({ error: 'Romify sign-in was declined or returned no authorization code.' });
      return;
    }
    res.writeHead(200, { 'Cache-Control': 'no-store' }).end('Romify sign-in received. You can return to the terminal.');
    complete({ code });
  });
  const timer = new AbortController();
  try {
    server.listen(port, loopback);
    await once(server, 'listening');
    console.log(`Sign in to ${config.displayName} in the browser. The smoke test only reads guidance and account access.`);
    await openBrowser(authorizationUrl);
    const result = await Promise.race([
      response,
      delay(180_000, { error: 'Timed out waiting for Romify sign-in.' }, { signal: timer.signal }),
    ]);
    if (result.error) throw new Error(result.error);
    if (await auth(provider, { ...authOptions, authorizationCode: result.code }) !== 'AUTHORIZED') {
      throw new Error('Romify did not authorize the smoke test.');
    }
    await useToken();
  } finally {
    timer.abort();
    server.close();
  }
}

async function listAll(request, field) {
  const items = [];
  let cursor;
  do {
    const page = await request(cursor ? { cursor } : undefined);
    items.push(...page[field]);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}

export async function smoke(config, { showGuidance = false, verifyRefresh = false } = {}) {
  const client = new Client({ name: 'romify-plugin-smoke', version: '0.1.0' });
  try {
    try {
      await connect(config, client, verifyRefresh);
    } catch (error) {
      // OAuth exceptions can contain raw server responses.
      throw new Error(`Romify connection failed (${error.code ?? error.name}). ${error.constructor === Error ? error.message : 'Check discovery, DCR, and sign-in in the selected environment.'}`);
    }
    const instructions = client.getInstructions();
    if (!instructions?.trim()) throw new Error('FAIL: initialize returned no server instructions.');
    console.log(`Server instructions:\n${instructions}`);
    const tools = await listAll((params) => client.request({ method: 'tools/list', params }, toolsWithExtensions), 'tools');
    const resources = await listAll((params) => client.listResources(params), 'resources');
    console.log(`PASS: listed ${tools.length} tools and ${resources.length} resources.`);
    const unannotated = tools.filter(({ title, annotations }) => !title?.trim()
      || !['readOnlyHint', 'destructiveHint', 'openWorldHint'].every((hint) => typeof annotations?.[hint] === 'boolean'));
    if (unannotated.length) throw new Error(`Missing title or annotations: ${unannotated.map(({ name }) => name).join(', ')}`);
    console.log('PASS: each listed tool declares a title and all three action annotations.');
    const declaresSecurity = tools.filter((tool) => Array.isArray(tool.securitySchemes) || Array.isArray(tool._meta?.securitySchemes));
    console.log(`Compatibility: ${declaresSecurity.length}/${tools.length} listed tools declare securitySchemes.`);
    const names = new Set(tools.map(({ name }) => name));
    async function call(name, args = {}) {
      const result = await client.callTool({ name, arguments: args });
      if (result.isError) throw new Error(`FAIL: ${name}${args.topic ? ` (${args.topic})` : ''}.`);
      return result;
    }
    let failed = false;
    for (const tool of Object.values(guidance.tools)) {
      console.log(`${names.has(tool) ? 'PASS' : 'FAIL'}: tool ${tool}`);
      failed ||= !names.has(tool);
    }
    await call(guidance.tools.principal);
    console.log('PASS: connected identity (not printed).');
    const index = await call(guidance.tools.guide);
    const guidanceText = (result) => result.content.filter(({ type }) => type === 'text').map(({ text }) => text).join('\n');
    if (showGuidance) console.log(`Guidance index:\n${guidanceText(index)}`);
    await call(guidance.tools.finder);
    console.log('PASS: guidance index and tool finder.');
    const live = new Set(index.structuredContent?.sections?.map(({name}) => name) ?? []);
    if (!live.size) throw new Error('Server did not return a structured guidance index.');
    const matrix = Object.fromEntries([...new Set([...live, ...guidance.skills.flatMap(({routes}) => Object.values(routes))])].sort().map((topic) => [
      topic, Object.fromEntries(guidance.skills.map(({name, routes}) => [name, Object.values(routes).includes(topic) ? '✓' : ''])),
    ]));
    console.table(matrix);
    for (const [topic, row] of Object.entries(matrix)) {
      const listed = live.has(topic);
      const covered = Object.values(row).some(Boolean);
      if (listed && covered) {
        const result = await call(guidance.tools.guide, { topic });
        if (showGuidance && topic === 'start') console.log(`Start guidance:\n${guidanceText(result)}`);
      }
      console.log(`${listed && covered ? 'PASS' : 'FAIL'}: topic ${topic}`);
      failed ||= !listed || !covered;
    }
    if (failed) throw new Error('Server tool or topic inventory does not match the routing guidance.');
  } finally {
    await client.close();
  }
}

entrypoint(import.meta.url, (args) => {
  const config = options(args, { 'show-guidance': { type: 'boolean' }, 'verify-refresh': { type: 'boolean' } });
  return smoke(config, { showGuidance: config['show-guidance'], verifyRefresh: config['verify-refresh'] });
});
