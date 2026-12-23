#!/usr/bin/env node
/**
 * Typechecks the live code samples in the docs (every ```tsx fence with `live`)
 * against the packages this site installs.
 *
 *   pnpm check:samples [path filter]
 *
 * Each sample becomes one file under .cache/samples, padded so that its line
 * numbers are the page's own; errors are reported at the page.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.cache/samples');
const filter = process.argv[2]?.replaceAll('\\', '/') ?? '';

/** The live samples of one page: the code, and the page line it starts on. */
function samplesOf(source) {
    const lines = source.split(/\r?\n/);
    const samples = [];
    for (let i = 0; i < lines.length; i++) {
        const open = /^(\s*)(`{3,})(\w+)(.*)$/.exec(lines[i]);
        if (!open) continue;
        const start = i + 1;
        do i++; while (i < lines.length && lines[i].trim() !== open[2]);
        if (open[3] === 'tsx' && /\blive\b/.test(open[4])) {
            samples.push({ start, code: lines.slice(start, i) });
        }
    }
    return samples;
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const pages = new Map();
let count = 0;
for (const file of readdirSync(join(root, 'src'), { recursive: true }).sort()) {
    const page = `src/${file.replaceAll('\\', '/')}`;
    if (!page.endsWith('.mdx') || !page.includes(filter)) continue;
    for (const { start, code } of samplesOf(readFileSync(join(root, page), 'utf8'))) {
        const name = `${page.replace(/^src\//, '').replace(/[^\w-]+/g, '_')}_${start}.tsx`;
        pages.set(name, page);
        // `export {}` keeps two samples from sharing one global scope.
        writeFileSync(join(out, name), '\n'.repeat(start) + code.join('\n') + '\nexport {};\n');
        count++;
    }
}
if (count === 0) {
    console.error(`No live samples found${filter && ` for "${filter}"`}.`);
    process.exit(1);
}

writeFileSync(join(out, 'tsconfig.json'), JSON.stringify({
    extends: '../../tsconfig.json',
    compilerOptions: { jsx: 'react-jsx', allowJs: false, types: [] },
    include: ['*.tsx'],
    exclude: [],
}));

const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc');
const { stdout, stderr, status } = spawnSync(process.execPath, [tsc, '-p', out, '--pretty', 'false'], { cwd: out, encoding: 'utf8' });

let errors = 0;
const text = stdout.replace(/^(?:.*[\\/])?([^\\/\n]+\.tsx)\((\d+),(\d+)\)/gm, (all, name, line, column) => {
    if (!pages.has(name)) return all;
    errors++;
    return `${pages.get(name)}:${line}:${column}`;
});
if (status !== 0) {
    console.error(text + stderr);
    console.error(`${errors} errors in ${count} live samples.`);
    process.exit(1);
}
console.log(`${count} live samples typecheck.`);
