import { join } from 'node:path';
import { entrypoint, json, platforms, root, write } from './common.mjs';

entrypoint(import.meta.url, async () => {
  await Promise.all(Object.entries(platforms.schemas).map(async ([name, url]) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
    await write(join(root, 'schemas', `${name}.json`), json(await response.json()));
  }));
});
