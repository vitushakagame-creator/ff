const icons = {
  search: '<circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4 4"/>',
  user: '<circle cx="12" cy="8" r="3.3"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>',
  box: '<path d="m3 7 9-4 9 4v10l-9 4-9-4Zm0 0 9 4 9-4m-9 4v10M7.5 5l9 4"/>',
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 2v-5a7.5 7.5 0 0 1-1-4.5A7.5 7.5 0 0 1 10.5 4h2a7.5 7.5 0 0 1 7.5 7.5Z"/><path d="M8 11h8m-8 4h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  code: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18 13 13 0 0 1 0-18Z"/>',
  android: '<path d="M4 18h16v-4a8 8 0 0 0-16 0Zm3-11L5 4m12 3 2-3M9 13h.01M15 13h.01"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  windows: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  heart: '<path d="M20.1 5.9a4.6 4.6 0 0 0-6.6 0L12 7.4l-1.5-1.5a4.7 4.7 0 0 0-6.6 6.6L12 20l8.1-7.5a4.7 4.7 0 0 0 0-6.6Z"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m14 6-6 6 6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  logout: '<path d="M10 4H5v16h5m5-4 4-4-4-4m4 4H9"/>',
  edit: '<path d="m4 17 1 3 3-1 12-12-4-4Zm10-12 4 4"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.box}</svg>`;
const categories = [['Программа','box'], ['Веб-сайт','globe'], ['Android','android'], ['iPhone','phone'], ['Windows','windows'], ['Linux','terminal'], ['Другое','dots']];
const languageOptions = [['text','Текст'], ['javascript','JavaScript'], ['typescript','TypeScript'], ['python','Python'], ['html','HTML'], ['css','CSS'], ['bash','Shell'], ['json','JSON'], ['cpp','C++'], ['java','Java'], ['kotlin','Kotlin'], ['swift','Swift']];
const acceptedImages = 'image/png,image/jpeg,image/webp,image/gif,image/avif';
const $ = selector => document.querySelector(selector);
const view = $('#view');
const dialog = $('#dialog');
const content = $('#dialog-content');
const search = $('#search');
const state = { user: null, sort: 'recent', route: null, sequence: 0, posts: new Map(), continuation: null };
let toastTimer;
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const encode = encodeURIComponent;
const media = key => '/api/media/' + key.split('/').map(encode).join('/');
const postPath = id => '#/post/' + encode(id);
const userPath = id => '#/user/' + encode(id);
const endpoint = (id, action = '') => '/api/posts/' + encode(id) + (action ? '/' + action : '');
const pagesPreview = document.body.hasAttribute('data-pages-preview');
const downloadPath = (id, action) => pagesPreview ? './downloads/' + encode(id) + '.txt' : endpoint(id, action);
const dateFmt = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'short', year: 'numeric' });
const date = value => `<time datetime="${new Date(value).toISOString()}">${dateFmt.format(value)}</time>`;
const button = (label, symbol, attributes = '', kind = '') => `<button class="button ${kind}" type="button" ${attributes}>${symbol ? icon(symbol) : ''}${label}</button>`;
const short = size => size < 1024 ? size + ' Б' : size < 1048576 ? (size / 1024).toFixed(1) + ' КБ' : (size / 1048576).toFixed(1) + ' МБ';

for (const slot of document.querySelectorAll('[data-icon]')) slot.innerHTML = icon(slot.dataset.icon);
let previewCatalog;

async function previewApi(path) {
  if (path === '/api/me') return { user: null };
  previewCatalog ??= fetch('./catalog.json').then(response => {
    if (!response.ok) throw new Error('Не удалось загрузить каталог проектов.');
    return response.json();
  }).catch(error => {
    previewCatalog = undefined;
    throw error;
  });
  const posts = await previewCatalog;
  const { pathname, searchParams } = new URL(path, location.origin);
  if (pathname === '/api/posts') {
    const query = (searchParams.get('q') || '').toLocaleLowerCase('ru');
    const filtered = posts.filter(post => ['type', 'category', 'author'].every(key => {
      const filter = searchParams.get(key);
      return !filter || post[key] === filter;
    }) && (!query || [post.title, post.description, post.nick, post.author].some(value => value.toLocaleLowerCase('ru').includes(query))));
    filtered.sort((a, b) => b.created - a.created);
    return { posts: filtered, total: filtered.length, page: 1 };
  }
  const id = decodeURIComponent(pathname.split('/')[3] || '');
  if (pathname.startsWith('/api/users/')) {
    const author = posts.find(post => post.author === id);
    if (author) return { user: { id, nick: author.nick, avatar: null } };
  } else {
    const post = posts.find(item => item.id === id);
    if (post) return { post, comments: [] };
  }
  throw new Error('Страница не найдена.');
}

async function api(path, method = 'GET', data) {
  if (pagesPreview) return previewApi(path);
  const isForm = data instanceof FormData;
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: data && !isForm ? { 'Content-Type': 'application/json' } : {},
      body: data ? isForm ? data : JSON.stringify(data) : undefined
    });
  } catch {
    throw new Error('Не удалось связаться с DevDock. Проверьте подключение или откройте опубликованный сайт.');
  }
  const payload = await response.json().catch(() => {
    throw new Error('Сайт не ответил на запрос. Обновите страницу и попробуйте ещё раз.');
  });
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Попробуйте ещё раз.'), { status: response.status });
  return payload;
}

function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function avatar(user, large = false) {
  const art = ['orbit', 'terminal', 'pixel'].includes(user.art) ? user.art : '';
  const classes = 'avatar ' + art + (large ? ' large' : '');
  return user.avatar
    ? `<img class="${classes}" src="${media(user.avatar)}" alt="">`
    : `<span class="${classes}" aria-hidden="true">${escape([...user.nick][0]?.toLocaleUpperCase('ru'))}</span>`;
}

function author(user) {
  return `<a class="author" href="${userPath(user.author)}">${avatar(user)}<span>${escape(user.nick)}</span></a>`;
}

function navLink(href, label, symbol, active) {
  return `<a class="nav-link${active ? ' active' : ''}" href="${href}" ${active ? 'aria-current="page"' : ''}>${icon(symbol)}<span>${label}</span></a>`;
}

function feedPath(type = '', category = '', q = '', page = 1) {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (category) params.set('category', category);
  if (q) params.set('q', q);
  if (page > 1) params.set('page', page);
  return '#/' + (params.size ? '?' + params : '');
}

function route() {
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  const [mode, id] = path.split('/').slice(1);
  const params = new URLSearchParams(query);
  let decoded = '';
  try { decoded = decodeURIComponent(id || ''); } catch { decoded = ''; }
  return {
    mode: mode || '', id: decoded,
    type: params.get('type') || '', category: params.get('category') || '',
    q: params.get('q') || '', page: Number(params.get('page')) || 1
  };
}

function paintNav() {
  const { mode, type, category, id } = state.route || {};
  $('#navigation').innerHTML = [
    navLink('#/', 'Лента', 'compass', !mode && !type && !category),
    navLink(feedPath('project'), 'Проекты', 'box', !mode && type === 'project' && !category),
    navLink(feedPath('discussion'), 'Обсуждения', 'chat', !mode && type === 'discussion'),
    !pagesPreview && (state.user
      ? navLink(userPath(state.user.id), 'Мои публикации', 'clock', mode === 'user' && id === state.user.id)
      : `<a class="nav-link" href="#/mine">${icon('clock')}<span>Мои публикации</span></a>`)
  ].filter(Boolean).join('');
  $('#categories').innerHTML = categories.map(([name, symbol]) => navLink(feedPath('project', name), name, symbol, !mode && category === name)).join('');
  $('#account').innerHTML = state.user
    ? avatar(state.user) + `<span>${escape(state.user.nick)}</span>`
    : icon('user') + '<span>Войти</span>';
}

function hero() {
  return `<section class="hero">
    <div class="hero-copy">
      <h1>Проекты сообщества</h1>
      <p>Программы, сайты и исходники, которыми делятся разработчики.</p>
      <div class="hero-actions">
        <a class="button primary" href="${feedPath('project')}">${icon('box')} Смотреть проекты</a>
        <a class="button ghost" href="${feedPath('discussion')}">${icon('chat')} Обсуждения</a>
      </div>
    </div>
    <div class="hero-art" aria-hidden="true">
      <i class="ring"></i><i class="ring second"></i><i class="spark"></i><i class="spark alt"></i>
      <div class="core">${icon('code')}</div><div class="satellite up">${icon('box')}</div><div class="satellite down">${icon('terminal')}</div>
    </div>
  </section>`;
}

function badge(post) {
  const discussion = post.type === 'discussion';
  const symbol = discussion ? 'chat' : categories.find(([name]) => name === post.category)?.[1];
  return `<span class="badge${discussion ? ' discussion' : ''}">${icon(symbol)}${escape(discussion ? 'Обсуждение' : post.category)}</span>`;
}

function stats(post, showDownloadLabel = false) {
  return `${pagesPreview ? '' : `<button class="metric${post.liked ? ' liked' : ''}" type="button" aria-label="Нравится" aria-pressed="${post.liked}" data-action="like" data-id="${escape(post.id)}">${icon('heart')}<span>${post.likes}</span></button>
    <a class="metric" href="${postPath(post.id)}?comments=1" aria-label="Комментарии, ${post.comments}">${icon('chat')}${post.comments}</a>`}
    ${post.type === 'project' || post.code ? `<a class="metric end${showDownloadLabel ? ' download-link' : ''}" href="${downloadPath(post.id, post.type === 'project' ? 'download' : 'code')}" download aria-label="Скачать${post.type === 'project' ? ' проект' : ' код'}${pagesPreview ? '' : '. Скачиваний: ' + post.downloads}" data-download="${escape(post.id)}">${icon('download')}${showDownloadLabel ? (post.type === 'project' ? 'Скачать' : 'Скачать код') : ''}${pagesPreview ? '' : `<span class="download-count">${post.downloads}</span>`}</a>` : ''}`;
}

function card(post) {
  const image = post.files.find(item => item.kind === 'image');
  const mark = post.files.find(item => item.kind === 'icon');
  const file = post.files.find(item => item.kind === 'file');
  const art = { orbit: 'layers', pixel: 'grid', terminal: 'terminal' };
  const symbol = art[post.art] || (post.type === 'discussion' ? 'chat' : 'box');
  return `<article class="card">
    <a class="cover ${art[post.art] ? post.art : ''}" href="${postPath(post.id)}" tabindex="-1" aria-hidden="true">
      ${image ? `<img src="${media(image.key)}" alt="" loading="lazy">` : `<span class="cover-symbol">${icon(symbol)}</span>`}
    </a>
    <div class="card-meta">${badge(post)}${post.demo ? '<span class="demo">Пример</span>' : file ? `<span class="file-size">${short(file.size)}</span>` : ''}</div>
    <h3>${mark ? `<img class="card-project-icon" src="${media(mark.key)}" alt="">` : ''}<a href="${postPath(post.id)}">${escape(post.title)}</a></h3>
    <p class="card-text">${escape(post.description)}</p>
    <div class="byline">${author(post)}${date(post.created)}</div>
    <div class="card-actions">${stats(post, true)}</div>
  </article>`;
}

function cards(posts, message, allowPublish = true) {
  posts.forEach(post => state.posts.set(post.id, post));
  return posts.length
    ? `<div class="grid">${posts.map(card).join('')}</div>`
    : `<div class="empty"><h3>Публикаций пока нет</h3><p>${message}</p>${allowPublish && !pagesPreview ? button('Создать публикацию', 'plus', 'data-action="new"') : ''}</div>`;
}

function pager(result, path) {
  if (result.total <= 18) return '';
  const pages = Math.ceil(result.total / 18);
  return `<nav class="pager" aria-label="Страницы">
    ${result.page > 1 ? `<a class="button" href="${path(result.page - 1)}">${icon('back')} Назад</a>` : ''}
    <span>${result.page} / ${pages}</span>
    ${result.page < pages ? `<a class="button" href="${path(result.page + 1)}">Дальше ${icon('chevron')}</a>` : ''}
  </nav>`;
}

function crumb(label) {
  return `<nav class="crumb" aria-label="Путь"><a href="#/">Лента</a>${icon('chevron')}<span>${escape(label)}</span></nav>`;
}

function renderFeed(r, result) {
  const { type, category, q } = r;
  const isMain = !type && !category && !q && r.page === 1;
  const heading = category || (q ? 'Результаты поиска' : type === 'project' ? 'Проекты' : type === 'discussion' ? 'Обсуждения' : 'Последние публикации');
  const subtitle = q ? 'По запросу «' + q + '»' : '';
  const tabs = [['', 'Все публикации'], ['project', 'Проекты'], ['discussion', 'Обсуждения']].map(([key, label]) =>
    `<a class="tab${key === type ? ' selected' : ''}" href="${feedPath(key, '', q)}" ${key === type ? 'aria-current="page"' : ''}>${label}</a>`
  ).join('');
  return `${isMain ? hero() : crumb(heading)}
    <div class="feed-head"><div><${isMain ? 'h2' : 'h1'}>${escape(heading)}</${isMain ? 'h2' : 'h1'}>${subtitle ? `<p>${escape(subtitle)}</p>` : ''}</div>
      ${pagesPreview ? '' : `<select class="sort" id="sort" aria-label="Сортировка"><option value="recent">Сначала новые</option><option value="popular" ${state.sort === 'popular' ? 'selected' : ''}>Популярные</option></select>`}
    </div>
    <nav class="tabs" aria-label="Тип публикации">${tabs}</nav>
    ${cards(result.posts, q ? 'Попробуйте другой запрос.' : 'В этой ленте ещё нет записей.', !q)}
    ${pager(result, page => feedPath(type, category, q, page))}`;
}

function renderProfile(user, result) {
  const own = state.user?.id === user.id;
  return `${crumb(own ? 'Мой профиль' : user.nick)}<section class="panel profile">
    ${avatar(user, true)}<div><h1>${escape(user.nick)}</h1><p>@${escape(user.id)}</p>${user.country ? `<p>${escape(user.country)}</p>` : ''}</div>
    ${own ? `<div class="profile-actions">${button('Изменить профиль', 'edit', 'data-action="profile"')}${button('Выйти', 'logout', 'data-action="logout"', 'ghost')}</div>` : ''}
  </section>
  <div class="feed-head"><div><h2>Публикации</h2><p>Всего: ${result.total}</p></div></div>
  ${cards(result.posts, own ? 'Здесь появятся ваши проекты и обсуждения.' : 'Этот участник ещё ничего не опубликовал.', own)}
  ${pager(result, page => userPath(user.id) + '?page=' + page)}`;
}

function richText(value) {
  return escape(value).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/\x60([^\x60\n]+)\x60/g, '<code>$1</code>');
}

function highlight(source) {
  const token = /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|\b(const|let|var|function|return|async|await|if|else|class|new|import|from|export|def|raise|for|in|true|false|null|None|print|public|private)\b|(\b\d+(?:\.\d+)?\b)/g;
  let output = '';
  let offset = 0;
  for (const match of source.matchAll(token)) {
    output += escape(source.slice(offset, match.index));
    const type = match[1] ? 'string' : match[2] ? 'comment' : match[3] ? 'key' : 'number';
    output += `<span class="syntax-${type}">${escape(match[0])}</span>`;
    offset = match.index + match[0].length;
  }
  return output + escape(source.slice(offset));
}

function renderDetail(post, comments) {
  state.posts.set(post.id, post);
  const file = post.files.find(item => item.kind === 'file');
  const mark = post.files.find(item => item.kind === 'icon');
  const pictures = post.files.filter(item => item.kind === 'image');
  const language = languageOptions.find(([code]) => code === post.language)?.[1] || escape(post.language);
  return `${crumb(post.type === 'project' ? 'Проект' : 'Обсуждение')}
    <div class="detail"><div>
      <article class="panel">
        ${badge(post)} ${post.demo ? '<span class="demo">Пример</span>' : ''}
        <h1>${mark ? `<img class="card-project-icon" src="${media(mark.key)}" alt="">` : ''} ${escape(post.title)}</h1>
        <div class="byline">${author(post)}${date(post.created)}</div>
        <div class="detail-body">${richText(post.description)}</div>
        ${pictures.length ? `<div class="detail-media">${pictures.map(({ key }, i) => `<a href="${media(key)}" target="_blank" rel="noopener"><img src="${media(key)}" alt="Изображение ${i + 1}"></a>`).join('')}</div>` : ''}
        ${post.code ? `<div class="code-frame"><div class="code-head"><span>${language}</span><div class="code-actions">
          ${button('Копировать', 'copy', 'data-action="copy" data-id="' + escape(post.id) + '"')}
          <a class="button" href="${downloadPath(post.id, 'code')}" download data-download="${escape(post.id)}">${icon('download')} Код</a>
        </div></div><pre><code>${highlight(post.code)}</code></pre></div>` : ''}
        <div class="card-actions">${stats(post)}</div>
      </article>
      ${pagesPreview ? '' : `<section id="comments" class="panel comments" tabindex="-1"><h2>Комментарии</h2>
        ${comments.length ? comments.map(comment => `<article class="comment"><div>${author(comment)}${date(comment.created)}</div><p>${richText(comment.body)}</p></article>`).join('') : '<p class="card-text">Пока нет комментариев.</p>'}
        ${state.user?.country ? `<form id="comment-form" class="comment-form" data-id="${escape(post.id)}">
          <label class="field">Ваш комментарий<textarea name="body" placeholder="Что думаете?" required maxlength="4000"></textarea></label>
          <p class="form-error" role="alert"></p><button class="button primary">Отправить</button>
        </form>` : button(state.user ? 'Заполнить профиль' : 'Войти, чтобы ответить', 'chat', 'data-action="reply"')}
      </section>`}
    </div>
    ${post.type === 'project' ? `<aside class="panel detail-sidebar"><h2>Файл проекта</h2>
    ${file ? `<p>${escape(file.name)} · ${short(file.size)}</p>` : '<p>Исходный код примера</p>'}
    <a class="button primary" href="${downloadPath(post.id, 'download')}" download data-download="${escape(post.id)}">${icon('download')} Скачать файл</a></aside>` : ''}
    </div>`;
}

async function render({ preserve = false } = {}) {
  const r = route();
  state.route = r;
  const seq = ++state.sequence;
  paintNav();
  search.value = r.q;
  if (!preserve) view.innerHTML = '<div class="loading" role="status">Загрузка…</div>';
  let html;
  try {
    if (r.mode === 'mine' && !pagesPreview) {
      if (state.user) {
        location.replace(userPath(state.user.id));
        return;
      }
      html = crumb('Мои публикации') + `<section class="empty"><h3>Мои публикации</h3><p>Войдите, чтобы посмотреть историю своего аккаунта.</p>${button('Войти', 'user', 'data-action="auth"', 'primary')}</section>`;
    } else if (r.mode === 'post' && r.id) {
      const data = await api(endpoint(r.id));
      if (seq !== state.sequence) return;
      html = renderDetail(data.post, data.comments);
    } else if (r.mode === 'user' && r.id) {
      const [profile, posts] = await Promise.all([api('/api/users/' + encode(r.id)), api('/api/posts?author=' + encode(r.id) + '&page=' + r.page)]);
      if (seq !== state.sequence) return;
      html = renderProfile(profile.user, posts);
    } else if (!r.mode) {
      const params = new URLSearchParams({ type: r.type, category: r.category, q: r.q, sort: state.sort, page: r.page });
      const result = await api('/api/posts?' + params);
      if (seq !== state.sequence) return;
      html = renderFeed(r, result);
    } else {
      html = crumb('Страница не найдена') + '<div class="empty"><h3>Страница не найдена</h3><a href="#/">Вернуться в ленту</a></div>';
    }
    if (seq !== state.sequence) return;
    view.innerHTML = html;
    if (!preserve && location.hash.endsWith('?comments=1')) {
      $('#comments')?.scrollIntoView({ block: 'center' });
      $('#comments')?.focus({ preventScroll: true });
    }
  } catch (error) {
    if (seq === state.sequence) view.innerHTML = `<div class="empty"><h3>${escape(error.message)}</h3>${button('Повторить', '', 'data-action="refresh"')}</div>`;
  }
}

function showDialog(title, subtitle, html) {
  content.innerHTML = `<div class="dialog-inner">
    <button type="button" class="close" data-action="close" aria-label="Закрыть">${icon('close')}</button>
    <h2 id="dialog-title">${title}</h2><p>${subtitle}</p>${html}
  </div>`;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  content.querySelector('input,select,textarea')?.focus();
}

function showAuth(register = false) {
  showDialog(register ? 'Создать аккаунт' : 'Вход в DevDock', register ? 'Выберите ID для входа и ник, который увидят другие.' : 'Введите свой ID и пароль.', `
    <form id="auth-form" method="post" novalidate data-register="${register}">
      <label class="field">ID<input name="id" placeholder="например, orbit_dev" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="24"><small>3–24 символа. Начните с латинской буквы или цифры. Дальше можно добавить дефис или подчёркивание.</small></label>
      ${register ? '<label class="field">Ник<input name="nick" placeholder="Как вас назвать?" autocomplete="nickname" required maxlength="32"></label>' : ''}
      <label class="field">Пароль<input name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" required minlength="8" maxlength="128"><small>От 8 до 128 символов. Можно использовать любые символы.</small></label>
      <p class="form-error" role="alert"></p>
      <div class="form-actions">${button(register ? 'Уже есть аккаунт' : 'Создать аккаунт', '', 'data-action="' + (register ? 'auth' : 'register') + '"', 'ghost')}
        <button class="button primary" type="submit">${register ? 'Зарегистрироваться' : 'Войти'}</button></div>
    </form>`);
}

function showProfile() {
  const user = state.user;
  showDialog(user.country ? 'Редактировать профиль' : 'Заполните профиль', 'Ваш ник, страна и иконка видны другим участникам.', `
    <form id="profile-form">
      <label class="field">Ник<input name="nick" required maxlength="32" autocomplete="nickname" value="${escape(user.nick)}"></label>
      <label class="field">Страна<input name="country" placeholder="Например, Польша" required maxlength="64" autocomplete="country-name" value="${escape(user.country)}"></label>
      <label class="field">Иконка профиля <small>Необязательно · до 5 МБ</small><input name="avatar" type="file" accept="${acceptedImages}"></label>
      <p class="form-error" role="alert"></p>
      <div class="form-actions"><button class="button primary">Сохранить профиль</button></div>
    </form>`);
}

function showComposer() {
  const isDiscussion = state.route.type === 'discussion';
  showDialog('Новая публикация', 'Поделитесь проектом или начните обсуждение.', `
    <form id="composer">
      <div class="form-grid">
        <label class="field">Тип публикации<select name="type"><option value="project">Проект с файлом</option><option value="discussion" ${isDiscussion ? 'selected' : ''}>Сообщение</option></select></label>
        <label class="field project-only">Категория<select name="category" required>
          <option value="">Выберите одну</option>${categories.map(([name]) => `<option ${state.route.category === name ? 'selected' : ''}>${name}</option>`).join('')}
        </select></label>
      </div>
      <label class="field">Название<input name="title" required maxlength="90" placeholder="Название проекта или тема обсуждения"></label>
      <label class="field">Описание<textarea name="description" required maxlength="16000" placeholder="Расскажите, чем хотите поделиться"></textarea><small>**Жирный текст** и &#96;код в строке&#96;</small></label>
      <div class="project-only">
        <label class="field">Файл проекта <small>Один файл до 25 МБ</small><input name="file" type="file" required></label>
        <div class="form-grid">
          <label class="field">Изображения <small>От 0 до 2, до 5 МБ каждое</small><input name="image" type="file" accept="${acceptedImages}" multiple></label>
          <label class="field">Иконка проекта <small>Необязательно · до 5 МБ</small><input name="icon" type="file" accept="${acceptedImages}"></label>
        </div>
      </div>
      <details><summary>Добавить фрагмент кода</summary>
        <label class="field">Язык<select name="language">${languageOptions.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
        <label class="field">Код<textarea class="code-input" name="code" maxlength="40000" spellcheck="false" placeholder="Вставьте код"></textarea></label>
      </details>
      <p class="form-error" role="alert"></p><div class="form-actions"><button class="button primary">${icon('plus')} Опубликовать</button></div>
    </form>`);
  updateComposer();
}

function updateComposer() {
  const form = $('#composer');
  const project = form.elements.type.value === 'project';
  for (const group of form.querySelectorAll('.project-only')) {
    group.hidden = !project;
    for (const field of group.querySelectorAll('input,select')) field.disabled = !project;
  }
}

function withUser(continuation) {
  state.continuation = continuation;
  if (!state.user) showAuth();
  else if (!state.user.country) showProfile();
  else runContinuation();
}

function runContinuation() {
  const resume = state.continuation;
  state.continuation = null;
  if (resume) resume();
}

async function like(button, id) {
  const post = state.posts.get(id);
  if (!post || button.disabled) return;
  button.disabled = true;
  try {
    const updated = await api(endpoint(id, 'like'), post.liked ? 'DELETE' : 'PUT');
    Object.assign(post, updated);
    button.classList.toggle('liked', post.liked);
    button.setAttribute('aria-pressed', String(post.liked));
    button.querySelector('span').textContent = post.likes;
  } catch (error) {
    notify(error.message);
  } finally {
    button.disabled = false;
  }
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

document.addEventListener('click', async event => {
  const downloadLink = event.target.closest('[data-download]');
  if (downloadLink) {
    const id = downloadLink.dataset.download;
    if (!pagesPreview && state.posts.has(id)) {
      // The browser streams the attachment. Refresh the count once the server records the request.
      setTimeout(async () => {
        try {
          const { post } = await api(endpoint(id));
          for (const link of document.querySelectorAll('[data-download]')) {
            if (link.dataset.download !== id || !link.classList.contains('metric')) continue;
            link.setAttribute('aria-label', (post.type === 'project' ? 'Скачать проект' : 'Скачать код') + '. Скачиваний: ' + post.downloads);
            link.querySelector('.download-count').textContent = post.downloads;
          }
        } catch { /* A future render will refresh the count. */ }
      }, 850);
    }
    return;
  }
  const target = event.target.closest('[data-action],#account');
  if (!target) return;
  const action = target.dataset.action || 'account';
  const id = target.dataset.id;
  if (action === 'new') withUser(showComposer);
  if (action === 'close') dialog.close();
  if (action === 'account') {
    if (!state.user) showAuth();
    else if (state.user.country) go(userPath(state.user.id));
    else showProfile();
  }
  if (action === 'auth' || action === 'register') showAuth(action === 'register');
  if (action === 'profile') showProfile();
  if (action === 'refresh') render();
  if (action === 'reply') withUser(() => {
    render({ preserve: true }).then(() => $('#comment-form textarea')?.focus());
  });
  if (action === 'like') withUser(() => {
    const current = view.querySelector('[data-action="like"][data-id="' + CSS.escape(id) + '"]');
    if (current) like(current, id);
  });
  if (action === 'copy') {
    try {
      await navigator.clipboard.writeText(state.posts.get(id).code);
      notify('Код скопирован.');
    } catch {
      const code = view.querySelector('pre code');
      const range = document.createRange();
      range.selectNodeContents(code);
      const selected = window.getSelection();
      selected.removeAllRanges();
      selected.addRange(range);
      notify('Код выделен. Скопируйте его сочетанием Ctrl+C.');
    }
  }
  if (action === 'logout') {
    try {
      await api('/api/logout', 'POST');
      state.user = null;
      go('#/');
      notify('Вы вышли из аккаунта.');
    } catch (error) { notify(error.message); }
  }
});

dialog.addEventListener('close', () => {
  if (!dialog.open) state.continuation = null;
});

document.addEventListener('change', event => {
  if (event.target.id === 'sort') {
    state.sort = event.target.value;
    if (state.route.page > 1) go(feedPath(state.route.type, state.route.category, state.route.q));
    else render({ preserve: true });
  }
  if (event.target.form?.id === 'composer' && event.target.name === 'type') updateComposer();
});

function authData(form) {
  const data = Object.fromEntries(new FormData(form));
  data.id = data.id.trim();
  const invalid = [
    ['id', !/^[a-z0-9][a-z0-9_-]{2,23}$/i.test(data.id), 'Укажите ID из 3–24 латинских букв, цифр, дефисов или подчёркиваний. Первый символ — буква или цифра.'],
    ['nick', form.dataset.register === 'true' && !data.nick?.trim(), 'Введите ник. Его будут видеть другие участники.'],
    ['password', data.password.length < 8 || data.password.length > 128, 'Введите пароль длиной от 8 до 128 символов.']
  ].find(([, bad]) => bad);
  if (invalid) {
    form.elements.namedItem(invalid[0]).focus();
    throw new Error(invalid[2]);
  }
  return data;
}

document.addEventListener('submit', async event => {
  const form = event.target;
  event.preventDefault();
  const formId = form.getAttribute('id');
  if (formId === 'search-form') {
    go(feedPath('', '', search.value.trim()));
    return;
  }
  const errorLine = form.querySelector('.form-error');
  const submit = event.submitter || form.querySelector('button[type="submit"], button:not([type])');
  if (!submit || submit.disabled) return;
  errorLine.textContent = '';
  submit.disabled = true;
  try {
    if (formId === 'auth-form') {
      const signingUp = form.dataset.register === 'true';
      const result = await api(signingUp ? '/api/register' : '/api/login', 'POST', authData(form));
      state.user = result.user;
      await render({ preserve: true });
      if (!state.user.country) {
        showProfile();
      } else {
        dialog.close();
        runContinuation();
        if (state.route.mode === 'mine') go(userPath(state.user.id));
        notify('Вы вошли в DevDock.');
      }
    } else if (formId === 'profile-form') {
      const { user } = await api('/api/profile', 'PUT', new FormData(form));
      state.user = user;
      await render({ preserve: true });
      dialog.close();
      if (state.route.mode === 'mine') go(userPath(user.id));
      runContinuation();
      notify('Профиль сохранён.');
    } else if (formId === 'composer') {
      const data = new FormData(form);
      if (data.getAll('image').filter(file => file.size).length > 2) throw new Error('Выберите максимум два изображения.');
      const { id } = await api('/api/posts', 'POST', data);
      dialog.close();
      go(postPath(id));
      notify('Публикация появилась в ленте.');
    } else if (formId === 'comment-form') {
      await api(endpoint(form.dataset.id, 'comments'), 'POST', Object.fromEntries(new FormData(form)));
      await render({ preserve: true });
      $('#comment-form textarea')?.focus({ preventScroll: true });
      notify('Комментарий отправлен.');
    }
  } catch (error) {
    errorLine.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

document.addEventListener('keydown', event => {
  if (event.key === '/' && !dialog.open && !event.target.closest('input,textarea,select,[contenteditable]')) {
    event.preventDefault();
    search.focus();
  }
});

window.addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  render();
  if (!pagesPreview && route().mode === 'mine' && !state.user) showAuth();
});

try {
  const { user } = await api('/api/me');
  state.user = user;
} catch { /* The feed will show service errors. */ }
await render();
if (state.user && !state.user.country) showProfile();
else if (!pagesPreview && route().mode === 'mine' && !state.user) showAuth();
