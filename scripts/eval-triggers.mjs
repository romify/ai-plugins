import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {guidance, targetDir} from './common.mjs';

const prompts = JSON.parse(readFileSync(new URL('../test/trigger-prompts.json', import.meta.url), 'utf8'));
const names = new Set(guidance.skills.map(({name}) => name));
const rows = [];
for (const [expected, examples] of Object.entries(prompts)) {
  for (const prompt of examples) {
    const result = spawnSync('claude', [
      '-p', prompt, '--plugin-dir', targetDir('claude'), '--output-format', 'stream-json',
      '--verbose', '--tools', 'Skill', '--no-session-persistence',
    ], {encoding: 'utf8', timeout: 120_000, maxBuffer: 8 * 1024 * 1024});
    if (result.error || result.status !== 0) throw new Error(`Claude trigger evaluation failed: ${result.error?.message ?? `exit ${result.status}`}`);
    const loaded = new Set();
    for (const line of result.stdout.trim().split('\n')) {
      const event = JSON.parse(line);
      if (event.type !== 'assistant') continue;
      for (const block of event.message?.content ?? []) {
        if (block.type !== 'tool_use' || block.name !== 'Skill') continue;
        const name = block.input?.skill?.split(':').at(-1);
        if (names.has(name)) loaded.add(name);
      }
    }
    const correct = expected === 'none' ? !loaded.size
      : loaded.has(expected) && [...loaded].every((name) => name === expected || name === 'romify');
    rows.push({prompt, expected, loaded, correct});
    console.log(`${correct ? 'PASS' : 'FAIL'} ${expected}: ${prompt} → ${[...loaded].join(', ') || 'none'}`);
  }
}
console.table([...names].map((skill) => {
  const expected = rows.filter((row) => row.expected === skill);
  const loaded = rows.filter((row) => row.loaded.has(skill) &&
    !(skill === 'romify' && row.expected !== 'romify' && row.correct));
  const matched = expected.filter((row) => row.loaded.has(skill)).length;
  return {skill, precision: loaded.length ? matched / loaded.length : 0, recall: matched / expected.length};
}));
if (rows.some(({correct}) => !correct)) process.exitCode = 1;
