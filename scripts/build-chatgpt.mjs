import { join } from 'node:path';
import { archive, packageFiles } from './build.mjs';
import { archivePath, entrypoint, json, options, productionHub, targetDir, write } from './common.mjs';

export function hostedFiles(config, appId) {
  if (config.hub === productionHub) throw new Error('The private ChatGPT build is for development only.');
  const id = appId?.replace(/^plugin_/, '');
  if (!id || !/^asdk_app_[a-zA-Z0-9]+$/.test(id)) {
    throw new Error('Pass --app-id with the registered dev ChatGPT app ID, not a URL.');
  }
  const { 'plugin.json': portable, 'mcp.json': _connection, ...shared } = packageFiles('openai', config);
  const { $schema, extensions, ...identity } = JSON.parse(portable);
  return {
    ...shared,
    '.codex-plugin/plugin.json': json({
      ...identity, ...extensions['com.openai'], skills: './skills/', apps: './.app.json',
    }),
    '.app.json': json({ apps: { [config.name]: { id, required: true } } }),
  };
}

entrypoint(import.meta.url, async (args) => {
  const config = options(args, { 'app-id': { type: 'string' } });
  const files = hostedFiles(config, config['app-id']);
  const marketplace = targetDir('openai-hosted');
  const packagePath = `plugins/${config.name}`;
  await Promise.all(Object.entries(files).map(([path, contents]) =>
    write(join(marketplace, packagePath, path), contents)));
  await write(join(marketplace, '.agents/plugins/marketplace.json'), json({
    name: 'romify-chatgpt-hosted',
    interface: { displayName: `${config.displayName} - Hosted` },
    plugins: [{ name: config.name, source: { source: 'local', path: `./${packagePath}` } }],
  }));
  await write(archivePath(config, 'chatgpt-hosted'), archive(files));
  console.log(`Built private ChatGPT dev marketplace: ${marketplace}`);
});
