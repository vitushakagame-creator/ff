const categories = ['Программа', 'Веб-сайт', 'Android', 'iPhone', 'Windows', 'Linux', 'Другое'];
const mimeTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];
const demos = [
  { id: 'demo-orbit', author: 'orbit-lab', nick: 'Orbit Lab', type: 'project', category: 'Веб-сайт', title: 'Orbit UI', description: 'Минималистичный набор компонентов для быстрых прототипов. Карточки, кнопки и готовые переменные для светлой темы.', language: 'css', code: ':root {\n  --orbit-accent: #6962f4;\n  --orbit-radius: 14px;\n}\n.orbit-card {\n  padding: 24px;\n  border: 1px solid #e4e6f1;\n  border-radius: var(--orbit-radius);\n}\n.orbit-button {\n  background: var(--orbit-accent);\n  color: white;\n  padding: 10px 16px;\n  border: 0;\n  border-radius: 8px;\n}', art: 'orbit', created: 1795878000000, demo: true },
  { id: 'demo-pixel', author: 'pixel-works', nick: 'Pixel Works', type: 'project', category: 'Программа', title: 'Pixel Toolkit', description: 'Небольшая утилита для перевода цветов из HEX в RGB. Пригодится при работе с интерфейсами и графикой.', language: 'python', code: 'def hex_to_rgb(value):\n    value = value.strip().lstrip("#")\n    if len(value) != 6:\n        raise ValueError("Expected six hexadecimal digits")\n    return tuple(int(value[n:n + 2], 16) for n in (0, 2, 4))\n\nif __name__ == "__main__":\n    print(hex_to_rgb(input("HEX: ")))', art: 'pixel', created: 1795791600000, demo: true },
  { id: 'demo-shell', author: 'terminal-notes', nick: 'Terminal Notes', type: 'discussion', category: '', title: 'Как вы организуете свои dotfiles?', description: 'Храню настройки в отдельном репозитории и делаю ссылки вручную. Интересно, какие инструменты и подходы используете вы.', language: 'bash', code: 'mkdir -p "$HOME/.config/devdock"\nprintf "%s\n" "theme=light" > "$HOME/.config/devdock/settings"', art: 'terminal', created: 1795705200000, demo: true }
].map(post => ({ ...post, files: [], avatar: null, country: '' }));

const types = { 'index.html': 'text/html; charset=utf-8', 'app.js': 'text/javascript; charset=utf-8', 'styles.css': 'text/css; charset=utf-8', 'mark.svg': 'image/svg+xml' };
const baseHeaders = {
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'"
};
const noCache = { ...baseHeaders, 'Cache-Control': 'no-store' };
const MB = 1024 * 1024;
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { ...noCache, ...headers } });
const time = () => Date.now();
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const publicUser = ({ id, nick, country, avatar }) => ({ id, nick, country, avatar });
const stmt = (env, sql, ...params) => env.DB.prepare(sql).bind(...params);
const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hashed = async value => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));

async function passwordHash(password, salt) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  let digest = encoder.encode(salt);
  for (let part = 0; part < 6; part++) {
    digest = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: digest, iterations: 100000, hash: 'SHA-256' }, key, 256);
  }
  return hex(digest);
}

function matches(a, b) {
  let difference = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return difference === 0;
}

function sessionCookie(token, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return 'devdock_session=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + (token ? 2592000 : 0) + secure;
}

function currentToken(request) {
  return /(?:^|;\s*)devdock_session=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie') || '')?.[1];
}

async function sessionUser(env, request) {
  const token = currentToken(request);
  if (!token) return null;
  return stmt(env, 'SELECT u.id, u.nick, u.country, u.avatar FROM sessions s JOIN users u ON s.user_id=u.id WHERE s.token=? AND s.expires>?', await hashed(token), time()).first();
}

async function requireUser(env, request, completed = true) {
  const user = await sessionUser(env, request);
  if (!user) fail(401, 'Войдите в аккаунт.');
  if (completed && !user.country) fail(403, 'Сначала заполните профиль.');
  return user;
}

async function body(request, limit, parse) {
  const declared = Number(request.headers.get('Content-Length'));
  if (declared > limit) fail(413, 'Превышен лимит размера загрузки.');
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'Заполните форму.');
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      fail(413, 'Превышен лимит размера загрузки.');
    }
    chunks.push(value);
  }
  try {
    const payload = new Blob(chunks);
    chunks.length = 0;
    return await new Response(payload, { headers: { 'Content-Type': request.headers.get('Content-Type') || '' } })[parse]();
  } catch {
    fail(400, 'Не удалось прочитать форму.');
  }
}

async function auth(env, request, register) {
  const data = await body(request, 8192, 'json');
  const id = clean(data?.id, 64).toLowerCase();
  const nick = clean(data?.nick, 32);
  const password = typeof data?.password === 'string' ? data.password : '';
  if (!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(id) || password.length < 8 || password.length > 128 || (register && !nick)) {
    fail(400, 'Укажите ID (3–24 латинских символа), пароль от 8 до 128 символов и ник при регистрации.');
  }
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const ipKey = await hashed('ip:' + ip);
  const idKey = await hashed('id:' + id);
  const now = time();
  await stmt(env, 'DELETE FROM attempts WHERE expires<=?', now).run();
  const hit = key => stmt(env, 'INSERT INTO attempts VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count', key, now + 900000).first();
  if ((await hit(ipKey)).count > 35 || (await hit(idKey)).count > 12) fail(429, 'Слишком много попыток. Повторите через 15 минут.');
  let user = await stmt(env, 'SELECT * FROM users WHERE id=?', id).first();
  if (register) {
    if (user || demos.some(post => post.author === id)) fail(409, 'Этот ID уже занят.');
    const salt = random();
    const digest = await passwordHash(password, salt);
    const inserted = await stmt(env, 'INSERT OR IGNORE INTO users(id,nick,salt,password,joined) VALUES (?,?,?,?,?) RETURNING id,nick,country,avatar', id, nick, salt, digest, now).first();
    if (!inserted) fail(409, 'Этот ID уже занят.');
    user = inserted;
  } else {
    const digest = await passwordHash(password, user?.salt || 'devdock');
    if (!user || !matches(user.password, digest)) fail(401, 'Проверьте ID и пароль.');
  }
  const token = random();
  await env.DB.batch([
    stmt(env, 'DELETE FROM sessions WHERE expires<=?', now),
    stmt(env, 'DELETE FROM attempts WHERE key=?', idKey),
    stmt(env, 'INSERT INTO sessions VALUES (?,?,?)', await hashed(token), id, now + 2592000000)
  ]);
  return json({ user: publicUser(user) }, register ? 201 : 200, { 'Set-Cookie': sessionCookie(token, request) });
}

function fileField(form, name) {
  return form.getAll(name).filter(value => typeof value !== 'string' && value.name && value.size);
}

async function imageType(file) {
  if (!mimeTypes.includes(file.type)) fail(400, 'Поддерживаются PNG, JPEG, WebP, GIF и AVIF.');
  const bytes = Array.from(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  const str = String.fromCharCode(...bytes);
  const valid = {
    'image/png': str.startsWith('\x89PNG\r\n\x1a\n'),
    'image/jpeg': bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
    'image/webp': str.startsWith('RIFF') && str.slice(8, 12) === 'WEBP',
    'image/gif': /^GIF8[79]a/.test(str),
    'image/avif': str.slice(4, 12) === 'ftypavif' || str.slice(4, 12) === 'ftypavis'
  };
  if (!valid[file.type]) fail(400, 'Файл изображения повреждён или имеет неверный формат.');
  return file.type;
}

async function storeFile(env, file, group, isImage, saved) {
  if (file.size > (isImage ? 5 : 25) * MB) fail(413, isImage ? 'Изображение должно быть до 5 МБ.' : 'Файл проекта должен быть до 25 МБ.');
  const type = isImage ? await imageType(file) : 'application/octet-stream';
  const key = group + '/' + crypto.randomUUID();
  const name = file.name.replace(/[\u0000-\u001f\u007f\\/]/g, '_').slice(0, 180).toWellFormed() || 'file';
  await env.BUCKET.put(key, file, { httpMetadata: { contentType: type }, customMetadata: { name } });
  saved.push(key);
  return { key, name, size: file.size };
}

async function profile(env, request) {
  const user = await requireUser(env, request, false);
  const form = await body(request, 5 * MB + 65536, 'formData');
  const nick = clean(form.get('nick'), 32);
  const country = clean(form.get('country'), 64);
  const avatars = fileField(form, 'avatar');
  if (!country || !nick || avatars.length > 1) fail(400, 'Укажите ник и страну, добавьте до одной иконки.');
  const saved = [];
  let avatar = user.avatar;
  try {
    if (avatars[0]) avatar = (await storeFile(env, avatars[0], 'avatar', true, saved)).key;
    const updated = await stmt(env, 'UPDATE users SET nick=?,country=?,avatar=? WHERE id=? RETURNING id,nick,country,avatar', nick, country, avatar, user.id).first();
    return json({ user: updated });
  } catch (error) {
    await Promise.allSettled(saved.map(key => env.BUCKET.delete(key)));
    throw error;
  }
}

async function createPost(env, request) {
  const user = await requireUser(env, request);
  const form = await body(request, 42 * MB, 'formData');
  const type = form.get('type');
  const title = clean(form.get('title'), 90);
  const description = clean(form.get('description'), 16000);
  const code = typeof form.get('code') === 'string' ? form.get('code') : '';
  const language = clean(form.get('language'), 24).replace(/[^a-z0-9+#_-]/gi, '') || 'text';
  const category = type === 'project' ? form.get('category') : '';
  const images = fileField(form, 'image');
  const icons = fileField(form, 'icon');
  const files = fileField(form, 'file');
  if (!['project', 'discussion'].includes(type) || !title || !description || code.length > 40000) fail(400, 'Укажите название и описание. Код может содержать до 40 000 символов.');
  if (type === 'project' && (!categories.includes(category) || files.length !== 1 || images.length > 2 || icons.length > 1)) {
    fail(400, 'Выберите одну категорию и один файл проекта. Можно добавить до двух изображений и одну иконку.');
  }
  if (type === 'discussion' && (images.length || icons.length || files.length)) fail(400, 'Для сообщения доступны текст и фрагмент кода.');
  const id = crypto.randomUUID();
  const saved = [];
  try {
    const attachments = [];
    for (const [kind, list] of [['file', files], ['image', images], ['icon', icons]]) {
      for (const item of list) attachments.push({ kind, ...await storeFile(env, item, kind + '/' + id, kind !== 'file', saved) });
    }
    await stmt(env, 'INSERT INTO posts VALUES (?,?,?,?,?,?,?,?,?,?)', id, user.id, type, category, title, description, code, language, JSON.stringify(attachments), time()).run();
    return json({ id }, 201);
  } catch (error) {
    await Promise.allSettled(saved.map(key => env.BUCKET.delete(key)));
    throw error;
  }
}

const selectPost = 'SELECT p.*,u.nick,u.country,u.avatar FROM posts p JOIN users u ON p.author=u.id';
const hydrate = post => ({ ...post, files: typeof post.files === 'string' ? JSON.parse(post.files) : post.files });
async function getPost(env, id) {
  const post = demos.find(item => item.id === id) || await stmt(env, selectPost + ' WHERE p.id=?', id).first();
  if (!post) fail(404, 'Публикация не найдена.');
  return hydrate(post);
}

async function stats(env, posts, user) {
  if (!posts.length) return [];
  const ids = posts.map(post => post.id);
  const slots = ids.map(() => '?').join(',');
  const [likes, comments, downloads] = await env.DB.batch([
    stmt(env, 'SELECT post_id,COUNT(*) n,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) mine FROM likes WHERE post_id IN (' + slots + ') GROUP BY post_id', user?.id || '', ...ids),
    stmt(env, 'SELECT post_id,COUNT(*) n FROM comments WHERE post_id IN (' + slots + ') GROUP BY post_id', ...ids),
    stmt(env, 'SELECT post_id,total n FROM downloads WHERE post_id IN (' + slots + ')', ...ids)
  ]);
  const lookup = result => new Map(result.results.map(row => [row.post_id, row]));
  const [L, C, D] = [likes, comments, downloads].map(lookup);
  return posts.map(post => ({ ...hydrate(post), likes: L.get(post.id)?.n || 0, liked: Boolean(L.get(post.id)?.mine), comments: C.get(post.id)?.n || 0, downloads: D.get(post.id)?.n || 0 }));
}

async function list(env, request, url) {
  const query = clean(url.searchParams.get('q'), 100).toLocaleLowerCase('ru');
  const type = url.searchParams.get('type') || '';
  const category = url.searchParams.get('category') || '';
  const author = clean(url.searchParams.get('author'), 24);
  const order = url.searchParams.get('sort');
  const page = Math.max(1, Math.min(1000, Number.parseInt(url.searchParams.get('page'), 10) || 1));
  const user = await sessionUser(env, request);
  const params = [];
  const conditions = [];
  if (author) { conditions.push('p.author=?'); params.push(author); }
  if (type) { conditions.push('p.type=?'); params.push(type); }
  if (category) { conditions.push('p.category=?'); params.push(category); }
  // SQLite's lower() covers ASCII. Scan title and body in JS for Unicode-aware search.
  const result = await stmt(env, selectPost + (conditions.length ? ' WHERE ' + conditions.join(' AND ') : '') + ' ORDER BY p.created DESC', ...params).all();
  const examples = demos.filter(post => (!author || post.author === author) && (!type || type === post.type) && (!category || category === post.category));
  const all = [...result.results, ...examples].filter(post => !query || [post.title, post.description, post.nick, post.author].some(value => value.toLocaleLowerCase('ru').includes(query)));
  all.sort((a, b) => b.created - a.created);
  if (order === 'popular' && all.length) {
    const likes = await stmt(env, 'SELECT post_id,COUNT(*) total FROM likes GROUP BY post_id').all();
    const counts = new Map(likes.results.map(row => [row.post_id, row.total]));
    all.sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0) || b.created - a.created);
  }
  const offset = (page - 1) * 18;
  return json({ posts: await stats(env, all.slice(offset, offset + 18), user), total: all.length, page });
}

function download(data, name) {
  const headers = {
    ...noCache, 'Content-Type': 'application/octet-stream',
    'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16)),
    'Content-Security-Policy': "default-src 'none'; sandbox"
  };
  return new Response(data, { headers });
}

async function postRoute(env, request, id, action) {
  const post = await getPost(env, id);
  const method = request.method;
  if (!action && method === 'GET') {
    const [item] = await stats(env, [post], await sessionUser(env, request));
    const comments = await stmt(env, 'SELECT c.*,u.nick,u.avatar FROM comments c JOIN users u ON c.author=u.id WHERE c.post_id=? ORDER BY c.created DESC LIMIT 200', id).all();
    return json({ post: item, comments: comments.results.reverse() });
  }
  if (method === 'GET' && ['download', 'code'].includes(action)) {
    let contents;
    let name;
    const file = post.files.find(item => item.kind === 'file');
    if (action === 'download' && file) {
      const object = await env.BUCKET.get(file.key);
      if (!object) fail(404, 'Файл не найден.');
      contents = object.body;
      name = file.name;
    } else if (post.code && (action === 'code' || post.demo)) {
      const ext = { javascript: 'js', typescript: 'ts', python: 'py', bash: 'sh', css: 'css', html: 'html', json: 'json' }[post.language] || 'txt';
      contents = post.code;
      name = (post.demo ? post.id.slice(5) : 'snippet') + '.' + ext;
    } else fail(404, 'Файл не найден.');
    await stmt(env, 'INSERT INTO downloads VALUES (?,1) ON CONFLICT(post_id) DO UPDATE SET total=total+1', id).run();
    return download(contents, name);
  }
  if (action === 'like' && ['PUT', 'DELETE'].includes(method)) {
    const user = await requireUser(env, request);
    const sql = method === 'PUT' ? 'INSERT OR IGNORE INTO likes(post_id,user_id) VALUES (?,?)' : 'DELETE FROM likes WHERE post_id=? AND user_id=?';
    await stmt(env, sql, id, user.id).run();
    const summary = await stmt(env, 'SELECT COUNT(*) total,COALESCE(MAX(user_id=?),0) liked FROM likes WHERE post_id=?', user.id, id).first();
    return json({ likes: summary.total, liked: Boolean(summary.liked) });
  }
  if (action === 'comments' && method === 'POST') {
    const user = await requireUser(env, request);
    const data = await body(request, 65536, 'json');
    const content = clean(data?.body, 4000);
    if (!content) fail(400, 'Напишите комментарий.');
    await stmt(env, 'INSERT INTO comments VALUES (?,?,?,?,?)', crypto.randomUUID(), id, user.id, content, time()).run();
    return json({ ok: true }, 201);
  }
  fail(404, 'Страница не найдена.');
}

async function dispatch(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  if (!['GET', 'HEAD'].includes(method)) {
    const origin = request.headers.get('Origin');
    if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') fail(403, 'Откройте сайт и повторите действие.');
  }
  const parts = path.split('/').slice(1);
  if (parts[0] === 'api') {
    if (path === '/api/me' && method === 'GET') return json({ user: await sessionUser(env, request) });
    if (path === '/api/register' && method === 'POST') return auth(env, request, true);
    if (path === '/api/login' && method === 'POST') return auth(env, request, false);
    if (path === '/api/logout' && method === 'POST') {
      const token = currentToken(request);
      if (token) await stmt(env, 'DELETE FROM sessions WHERE token=?', await hashed(token)).run();
      return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', request) });
    }
    if (path === '/api/profile' && method === 'PUT') return profile(env, request);
    if (path === '/api/posts' && method === 'GET') return list(env, request, url);
    if (path === '/api/posts' && method === 'POST') return createPost(env, request);
    if (parts[1] === 'posts' && parts[2] && parts.length <= 4) return postRoute(env, request, parts[2], parts[3]);
    if (parts[1] === 'users' && parts[2] && parts.length === 3 && method === 'GET') {
      const user = await stmt(env, 'SELECT id,nick,country,avatar FROM users WHERE id=?', parts[2]).first();
      const demo = demos.find(post => post.author === parts[2]);
      if (!user && !demo) fail(404, 'Пользователь не найден.');
      return json({ user: user || { id: demo.author, nick: demo.nick, country: '', avatar: null } });
    }
    if (parts[1] === 'media' && method === 'GET' && /^\/api\/media\/(?:avatar\/[a-f0-9-]{36}|(?:image|icon)\/[a-f0-9-]{36}\/[a-f0-9-]{36})$/.test(path)) {
      const object = await env.BUCKET.get(parts.slice(2).join('/'));
      if (!object || !mimeTypes.includes(object.httpMetadata?.contentType)) fail(404, 'Изображение не найдено.');
      return new Response(object.body, { headers: { ...baseHeaders, 'Content-Type': object.httpMetadata.contentType, 'Cache-Control': 'public, max-age=86400' } });
    }
    fail(404, 'Страница не найдена.');
  }
  const name = path === '/' ? 'index.html' : path.slice(1);
  if (!['GET', 'HEAD'].includes(method) || !Object.hasOwn(types, name)) fail(404, 'Страница не найдена.');
  return new Response(method === 'HEAD' ? null : assets[name], { headers: { ...noCache, 'Content-Type': types[name] } });
}

export default {
  async fetch(request, env) {
    try {
      return await dispatch(request, env);
    } catch (error) {
      if (!error.status) console.error(error);
      return json({ error: error.status ? error.message : 'Сервис временно недоступен.' }, error.status || 500);
    }
  }
};
