import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

await import('./build.mjs');
const { default: worker } = await import('./dist/server/index.js');
const data = resolve(process.env.DEVDOCK_DATA || fileURLToPath(new URL('./.data', import.meta.url)));
await mkdir(data, { recursive: true });
const sql = new DatabaseSync(resolve(data, 'community.sqlite'));
sql.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
sql.exec(await readFile(new URL('./drizzle/0000_devdock.sql', import.meta.url), 'utf8'));

const DB = {
  prepare(query) {
    return {
      bind(...args) {
        const statement = sql.prepare(query);
        return {
          async first() { return statement.get(...args) || null; },
          async all() { return { results: statement.all(...args) }; },
          async run() { return statement.run(...args); },
          execute() { return { results: statement.all(...args) }; }
        };
      }
    };
  },
  async batch(statements) {
    sql.exec('BEGIN');
    try {
      const results = statements.map(statement => statement.execute());
      sql.exec('COMMIT');
      return results;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }
};

function objectPath(key) {
  if (!/^(?:avatar\/[a-f0-9-]{36}|(?:file|image|icon)\/[a-f0-9-]{36}\/[a-f0-9-]{36})$/.test(key)) throw new Error('Invalid object key');
  return resolve(data, 'objects', ...key.split('/'));
}
const BUCKET = {
  async put(key, file, metadata) {
    const path = objectPath(key);
    await mkdir(resolve(path, '..'), { recursive: true });
    try {
      await pipeline(Readable.fromWeb(file.stream()), createWriteStream(path));
      await writeFile(path + '.json', JSON.stringify(metadata), 'utf8');
    } catch (error) {
      await this.delete(key);
      throw error;
    }
  },
  async get(key) {
    const path = objectPath(key);
    if (!existsSync(path + '.json') || !existsSync(path)) return null;
    return { ...JSON.parse(await readFile(path + '.json', 'utf8')), body: Readable.toWeb(createReadStream(path)) };
  },
  async delete(key) {
    const path = objectPath(key);
    await Promise.allSettled([unlink(path), unlink(path + '.json')]);
  }
};

const port = Number(process.env.PORT || 4178);
const host = process.env.DEVDOCK_HOST || '127.0.0.1';
const server = createServer(async (incoming, outgoing) => {
  try {
    const headers = new Headers(incoming.headers);
    headers.set('cf-connecting-ip', incoming.socket.remoteAddress || 'local');
    const request = new Request('http://' + (incoming.headers.host || 'localhost') + incoming.url, {
      method: incoming.method, headers,
      ...(['GET', 'HEAD'].includes(incoming.method) ? {} : { body: Readable.toWeb(incoming), duplex: 'half' })
    });
    const response = await worker.fetch(request, { DB, BUCKET });
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch (error) {
    if (!outgoing.destroyed) {
      if (!outgoing.headersSent) outgoing.writeHead(500);
      outgoing.end();
      console.error(error);
    }
  }
});
server.listen(port, host, () => console.log('DevDock: http://' + host + ':' + port));
