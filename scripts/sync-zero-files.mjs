#!/usr/bin/env node
/**
 * The files under public/zero are served at addresses that zero's published
 * packages point at: the JSON schemas, the anatomy manifest and llms.txt. They
 * are copies from the installed @sigx/zero and @sigx/zero-kit.
 *
 *   pnpm sync:zero    copy them again, after either package was updated
 *   pnpm check:zero   fail when a served copy differs (CI gate)
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const served = join(root, 'public/zero');
const check = process.argv.includes('--check');

const packageFile = (specifier) => fileURLToPath(import.meta.resolve(specifier));
const manifest = packageFile('@sigx/zero/manifest.json');
const schemas = join(dirname(packageFile('@sigx/zero-kit')), 'schemas');

const isSchema = (name) => name.endsWith('.schema.json');

/** Served path → the file in the package. */
const sources = new Map([
    ['manifest.json', manifest],
    ['llms.txt', join(dirname(manifest), '../llms.txt')],
    ...readdirSync(schemas).filter(isSchema).map((name) => [`schemas/${name}`, join(schemas, name)]),
]);

/** A Windows checkout may have CRLF in the served copy. */
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

const changes = [];
mkdirSync(join(served, 'schemas'), { recursive: true });
for (const [path, source] of sources) {
    const target = join(served, path);
    const text = read(source);
    if (existsSync(target) && read(target) === text) continue;
    changes.push(`${existsSync(target) ? 'differs' : 'missing'}  public/zero/${path}`);
    if (!check) writeFileSync(target, text);
}
// A schema the kit no longer ships.
for (const name of readdirSync(join(served, 'schemas')).filter(isSchema)) {
    if (sources.has(`schemas/${name}`)) continue;
    changes.push(`not in the package  public/zero/schemas/${name}`);
    if (!check) unlinkSync(join(served, 'schemas', name));
}

const { zeroVersion } = JSON.parse(read(manifest));
if (changes.length === 0) {
    console.log(`public/zero matches zero ${zeroVersion} (${sources.size} files)`);
} else {
    console.log(changes.join('\n'));
    if (check) {
        console.error(`\npublic/zero does not match the installed zero ${zeroVersion}: run \`pnpm sync:zero\` and commit the result`);
        process.exit(1);
    }
    console.log(`\npublic/zero is now zero ${zeroVersion}`);
}
