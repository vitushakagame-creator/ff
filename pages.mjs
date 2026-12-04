import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

await import('./build.mjs');
const { demos } = await import('./dist/server/index.js');
const output = new URL('./dist/pages/', import.meta.url);
const downloads = new URL('./downloads/', output);
await mkdir(downloads, { recursive: true });

const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');
const preview = html.replace('<body>', '<body data-pages-preview>')
  .replace('<main id="main">', '<main id="main"><p class="preview-notice">Демо на GitHub Pages. Здесь доступны просмотр и скачивание примеров.</p>');
await writeFile(new URL('./index.html', output), preview);
await writeFile(new URL('./catalog.json', output), JSON.stringify(demos));

await Promise.all([
  ...['styles.css', 'app.js', 'mark.svg'].map(name => copyFile(new URL('./public/' + name, import.meta.url), new URL(name, output))),
  ...demos.filter(post => post.code).map(post => writeFile(new URL(post.id + '.txt', downloads), post.code))
]);
