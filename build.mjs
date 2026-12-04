import { readFile, mkdir, writeFile } from 'node:fs/promises';

const staticFiles = ['index.html', 'styles.css', 'app.js', 'mark.svg'];
const assets = Object.fromEntries(await Promise.all(staticFiles.map(async name => [
  name, await readFile(new URL('./public/' + name, import.meta.url), 'utf8')
])));
const worker = await readFile(new URL('./worker.mjs', import.meta.url), 'utf8');
await mkdir(new URL('./dist/server/', import.meta.url), { recursive: true });
await writeFile(new URL('./dist/server/index.js', import.meta.url), 'const assets = ' + JSON.stringify(assets) + ';\n' + worker);
