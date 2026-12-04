import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

await import('./build.mjs');
const { demos } = await import('./dist/server/index.js');
const output = new URL('./dist/pages/', import.meta.url);
const downloads = new URL('./downloads/', output);
await mkdir(downloads, { recursive: true });

const html = await readFile(new URL('./public/index.html', import.meta.url), 'utf8');
const staticAssets = ['styles.css', 'app.js', 'mark.svg'];
let preview = html.replace('<body>', '<body data-pages-preview>')
  .replace('<main id="main">', '<main id="main"><p class="preview-notice">Демо на GitHub Pages. Здесь доступны просмотр и скачивание примеров.</p>');
for (const name of staticAssets) {
  const contents = await readFile(new URL('./public/' + name, import.meta.url));
  const version = createHash('sha256').update(contents).digest('hex').slice(0, 12);
  const versioned = name.replace('.', '.' + version + '.');
  preview = preview.replaceAll('./' + name + '"', './' + versioned + '"');
  await writeFile(new URL(versioned, output), contents);
}
await writeFile(new URL('./index.html', output), preview);
await writeFile(new URL('./catalog.json', output), JSON.stringify(demos));

await Promise.all(demos.filter(post => post.code).map(post => writeFile(new URL(post.id + '.txt', downloads), post.code)));
