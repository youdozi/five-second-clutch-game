// The folder must work from any address and without a network: only relative paths, nothing from outside.
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fileFor } from '../serve.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const scripts = (await readdir(join(ROOT, 'js'), { recursive: true })).filter((name) => name.endsWith('.js'));
const read = (name) => readFile(join(ROOT, name), 'utf8');

test('every import is relative and leads to a file of this folder', async () => {
  const known = new Set(scripts.map((name) => join(ROOT, 'js', name)));
  for (const name of scripts) {
    const source = await read(join('js', name));
    for (const [, path] of source.matchAll(/^(?:import|export)[^;]*? from '([^']+)'/gm)) {
      assert.match(path, /^\.\.?\//, `${name} imports ${path}`);
      assert.ok(known.has(resolve(ROOT, 'js', dirname(name), path)), `${name} imports ${path}`);
    }
  }
});

test('the page and the scripts load nothing from outside', async () => {
  for (const name of ['index.html', 'style.css', ...scripts.map((script) => join('js', script))]) {
    const source = (await read(name)).replaceAll('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(source, /https?:\/\/|\bfetch\(|XMLHttpRequest|WebSocket/, name);
  }
  assert.doesNotMatch(await read('index.html'), /(src|href)="\//);
});

test('the server gives out only what is in the folder', () => {
  const root = '/games/clutch/';
  assert.equal(fileFor('/', root), '/games/clutch/index.html');
  assert.equal(fileFor('/five/js/a.js', root, '/five/'), '/games/clutch/js/a.js');
  for (const address of ['/../secret', '/%2e%2e/secret', '/..%2fsecret', '/.git/config', '/%', '/a%00b']) {
    const file = fileFor(address, root);
    assert.ok(file === null || file.startsWith(root), `${address} gives ${file}`);
  }
});
