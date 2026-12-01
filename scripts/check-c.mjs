#!/usr/bin/env node
// Verifies every compilable C example in src/lessons/**/code.ts (those containing a
// `/* Compile: gcc ... */` header) with `gcc -std=gnu11 -Wall -Wextra -Werror -fsyntax-only`.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const lessonsDir = join(root, 'src/lessons');

function findCodeFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '_templates') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) findCodeFiles(full, out);
    else if (name === 'code.ts') out.push(full);
  }
  return out;
}

const gccCheck = spawnSync('gcc', ['--version'], { stdio: 'ignore' });
if (gccCheck.status !== 0) {
  console.log('check-c: gcc not found, skipping C syntax verification.');
  process.exit(0);
}

const files = findCodeFiles(lessonsDir).sort();
let checked = 0;
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const headers = [...src.matchAll(/\/\*\s*Compile:\s*gcc\s+([^\n*]+)\*\//g)];
  if (headers.length === 0) continue;

  for (let i = 0; i < headers.length; i++) {
    const h = headers[i];
    const start = (h.index ?? 0) + h[0].length;
    const end = i + 1 < headers.length ? (headers[i + 1].index ?? src.length) : src.length;
    const slice = src.slice(start, end);
    const snippet = /(?:parseMarkedCode\(\s*|const\s+\w+\s*=\s*)`([\s\S]*?)`/.exec(slice);
    if (!snippet) {
      throw new Error(
        `${file} (snippet #${i + 1}): has Compile header (${h[1].trim()}) without following C template literal`,
      );
    }

    // Unescape template literal sequences (e.g. \\n → \n) and strip trailing //@mark tags.
    const cCode = snippet[1]
      .replace(/\\\\/g, '\\')
      .replace(/\\`/g, '`')
      .replace(/\\\$/g, '$')
      .split('\n')
      .map((l) => l.replace(/\s*\/\/@[\w,-]+\s*$/, ''))
      .join('\n');

    const extraFlags = [];
    if (h[1].includes('-pthread')) extraFlags.push('-pthread');
    if (h[1].includes('-fopenmp')) extraFlags.push('-fopenmp');
    try {
      execFileSync(
        'gcc',
        [
          '-x',
          'c',
          '-std=gnu11',
          '-Wall',
          '-Wextra',
          '-Werror',
          '-fsyntax-only',
          ...extraFlags,
          '-',
        ],
        { input: cCode, stdio: ['pipe', 'pipe', 'pipe'] },
      );
      checked++;
    } catch (err) {
      console.error(
        `C syntax check failed for ${file} (snippet #${i + 1}: ${h[1].trim()}):\n${err.stderr?.toString() ?? err}`,
      );
      process.exit(1);
    }
  }
}
console.log(
  `check-c: ${checked} compilable C example(s) passed gcc -std=gnu11 -Wall -Wextra -Werror.`,
);
