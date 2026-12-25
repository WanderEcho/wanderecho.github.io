import * as vault from './vault';
import { Repository, assetOK, assetPath, type Snapshot, type Remote } from './github';
import type { Note } from './notes';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => el<HTMLInputElement>(id);
const button = (id: string) => el<HTMLButtonElement>(id);
const dialog = (id: string) => el<HTMLDialogElement>(id);
const fields = ['title', 'date', 'description', 'minutes', 'tags', 'alt', 'body'] as const;
const auth = el<HTMLFormElement>('auth');
const editor = el<HTMLTextAreaElement>('body');
const studio = el('studio');
const narrow = matchMedia('(max-width:760px)');
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const postsURL = base + '/journal.json';
const requested = new URL(location.href).searchParams.get('post');
const dbFlag = 'journal.writer.ready';
const actions = 'https://github.com/WanderEcho/wanderecho.github.io/actions';
let repo: Repository, key: CryptoKey, note: Note, notes: typeof import('./notes');
let cache: Snapshot | undefined;
let local = new Map<string, Note>();
const titles = new Map<string, string>();
const assets = new Map<string, string>();
let initialized = false,
  opened = false,
  busy = false,
  dirty = false,
  revision = 0,
  view = 'edit';
let autosave = 0,
  timer = 0,
  previewTimer = 0,
  noticeTimer = 0,
  rendering = 0;
let pending = Promise.resolve();
let publishing = 0;

function errorText(err: unknown) {
  if (err instanceof DOMException) return '浏览器未能完成操作，请检查本机存储空间、隐私设置或文件格式。';
  return err instanceof Error ? err.message : '操作失败，请稍后再试。';
}
function notify(text: string, link?: string, label = '查看部署进度') {
  const output = el('notice');
  clearTimeout(noticeTimer);
  output.textContent = text;
  output.hidden = false;
  if (link) {
    const a = document.createElement('a');
    a.href = link;
    a.textContent = label;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    output.append(a);
  }
  noticeTimer = window.setTimeout(() => (output.hidden = true), link ? 22000 : 8500);
}
function showError(err: unknown) {
  const message = errorText(err);
  const panel = document.querySelector<HTMLDialogElement>('dialog.w-paper[open]');
  if (panel) {
    const out = panel.querySelector('p[role=alert]') || panel.appendChild(document.createElement('p'));
    out.setAttribute('role', 'alert');
    out.textContent = message;
    out.scrollIntoView({ block: 'nearest' });
  } else notify(message);
}
async function run(job: () => Promise<void>) {
  if (busy) return;
  busy = true;
  for (const element of [studio, auth, el('library'), el('lock')]) element.inert = true;
  document.querySelectorAll<HTMLDialogElement>('dialog.w-paper').forEach((d) => (d.inert = true));
  try {
    await job();
  } catch (error) {
    showError(error);
  } finally {
    busy = false;
    for (const element of [studio, auth, el('library'), el('lock')]) element.inert = false;
    document.querySelectorAll<HTMLDialogElement>('dialog.w-paper').forEach((d) => (d.inert = false));
  }
}
function action(id: string, job: () => Promise<void>) {
  button(id).onclick = () => void run(job);
}
function readyFlag(ready: boolean) {
  try {
    if (ready) localStorage.setItem(dbFlag, '1');
    else localStorage.removeItem(dbFlag);
  } catch {}
}
async function start() {
  if (
    window.self !== window.top ||
    !isSecureContext ||
    !crypto.subtle ||
    !['wanderecho.github.io', 'localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  ) {
    el('intro').textContent = '请在独立窗口从 https://wanderecho.github.io/write/ 打开写作台。';
    return;
  }
  initialized = await vault.configured();
  readyFlag(initialized);
  el('intro').textContent = initialized
    ? '输入本机管理密码，继续写作。'
    : '首次使用请在自己的设备上配置。密码由你设置，只用于解锁这个浏览器。';
  el('first').hidden = el('repeat').hidden = initialized;
  input('token').required = input('confirm-password').required = !initialized;
  input('password').minLength = initialized ? 1 : 12;
  input('password').placeholder = initialized ? '输入管理密码' : '至少 12 位，请勿使用 GitHub 密码';
  el('forget').hidden = !initialized;
  if (!initialized) el('enter').querySelector('span')!.textContent = '验证并加密保存';
  auth.hidden = false;
}
start().catch(() => (el('intro').textContent = '本机存储不可用，请开启此网站的浏览器存储权限后刷新。'));
auth.onsubmit = (e) => {
  e.preventDefault();
  void run(async () => {
    const pw = input('password').value;
    const token = input('token').value.trim();
    if (!initialized && (pw.trim().length < 12 || pw !== input('confirm-password').value))
      throw Error('两次密码须相同，且至少 12 位。');
    if (!initialized && pw === token) throw Error('请单独设置管理密码。');
    el('intro').textContent = '正在解锁…';
    try {
      if (!initialized) await new Repository(token).verify();
      const credentials = initialized ? await vault.unlock(pw) : await vault.setup(pw, token);
      auth.reset();
      if (!initialized) await start();
      key = credentials.key;
      repo = new Repository(credentials.token);
      notes = await import('./notes');
      local = await vault.drafts<Note>(key);
    } catch (error) {
      input('password').value = '';
      input('confirm-password').value = '';
      el('intro').textContent = errorText(error);
      return;
    }
    opened = true;
    el('gate').hidden = el('back').hidden = true;
    studio.hidden = el('library').hidden = el('lock').hidden = false;
    resetIdle();
    setView(narrow.matches ? 'edit' : 'split');
    load(local.get(requested || '') || notes.create());
    try {
      await refresh();
      if (requested && cache?.posts.has(requested) && !local.has(requested))
        await read(cache.posts.get(requested)!);
      else if (!requested) openLibrary();
      else if (local.has(requested)) notify('已打开本机草稿。');
      else notify('手记未找到，请从手记库选择。');
    } catch (e) {
      notify(errorText(e) + ' 可继续写本机草稿，或从手记库更换 Token。');
    }
  });
};
action('forget', async () => {
  if (
    prompt(
      '这会永久清除此浏览器的加密 Token、草稿和未发布配图，不影响仓库，也不会吊销 Token。输入“清除本机”确认。',
    ) !== '清除本机'
  )
    return;
  await vault.resetDevice();
  readyFlag(false);
  location.reload();
});
function resetIdle() {
  if (!opened) return;
  clearTimeout(timer);
  timer = window.setTimeout(
    () => {
      if (busy) resetIdle();
      else void run(lock);
    },
    15 * 60 * 1000,
  );
}
for (const name of ['keydown', 'pointerdown', 'input', 'wheel'])
  document.addEventListener(name, resetIdle, { passive: true });
async function lock() {
  await flush();
  opened = false;
  location.replace(location.pathname + location.search);
}
action('lock', lock);
window.addEventListener('beforeunload', (event) => {
  if (opened && (dirty || busy)) {
    event.preventDefault();
  }
});
window.addEventListener('pagehide', () => {
  auth.reset();
  document.querySelectorAll<HTMLInputElement>('input[type=password]').forEach((field) => (field.value = ''));
  studio.hidden = true;
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && opened && dirty) void flush().catch(showError);
});

function capture() {
  for (const f of fields) note[f] = input(f).value;
}
function change() {
  capture();
  dirty = true;
  revision++;
  el('save-status').textContent = '等待自动保存';
  clearTimeout(autosave);
  autosave = window.setTimeout(() => void flush().catch(showError), 850);
  renderSoon();
}
for (const f of fields) input(f).addEventListener('input', change);
async function flush() {
  clearTimeout(autosave);
  if (!dirty) return pending;
  const current = revision;
  const data = { ...note, images: { ...note.images } };
  pending = pending
    .catch(() => {})
    .then(async () => {
      await vault.save(key, data.slug, data);
      local.set(data.slug, data);
      if (current === revision) {
        dirty = false;
        updateAddress();
        el('save-status').textContent = '草稿已加密保存在本机';
      }
    });
  try {
    await pending;
  } catch {
    el('save-status').textContent = '保存失败，请导出备份';
    throw Error('本机草稿保存失败，请检查存储空间并导出 Markdown。');
  }
}
function updateAddress() {
  const query = note.sha || local.has(note.slug) ? '?post=' + encodeURIComponent(note.slug) : '';
  if (location.search !== query) history.replaceState(null, '', location.pathname + query);
}
function load(data: Note) {
  revision++;
  note = { ...data, images: { ...data.images } };
  dirty = false;
  for (const f of fields) input(f).value = note[f];
  el('save-status').textContent = local.has(note.slug)
    ? '本机草稿'
    : note.sha
      ? '已载入仓库版本'
      : '新手记 · 自动保存到本机';
  el('file-name').textContent = note.slug + '.' + note.ext;
  el('delete').hidden = !note.sha;
  el('history').hidden = !note.sha;
  el('publish').lastChild!.textContent = note.sha ? '更新' : '发布';
  el<HTMLDetailsElement>('metadata').open = false;
  editor.scrollTop = el('preview').scrollTop = 0;
  el('notice').hidden = true;
  updateAddress();
  if (view === 'preview') setView(narrow.matches ? 'edit' : 'split');
  renderSoon();
}
function setView(next: string) {
  view = next;
  document.querySelector<HTMLElement>('.w-body')!.dataset.mode = view;
  document
    .querySelectorAll<HTMLElement>('[data-view]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  if (note) renderSoon();
}
narrow.onchange = () => {
  if (narrow.matches && view === 'split') setView('edit');
  else if (!narrow.matches && view === 'edit') setView('split');
};
document
  .querySelectorAll<HTMLElement>('[data-view]')
  .forEach((b) => (b.onclick = () => setView(b.dataset.view!)));
button('focus').onclick = () => {
  const on = document.body.classList.toggle('focused');
  button('focus').setAttribute('aria-pressed', String(on));
  window.scrollTo({ top: 0, behavior: 'instant' });
};
function renderSoon() {
  el('words').textContent = note.body.replace(/\s/g, '').length + ' 字';
  const cover = !!note.cover;
  for (const id of ['thumbnail', 'alt-wrap', 'remove-cover']) el(id).hidden = !cover;
  clearTimeout(previewTimer);
  const id = ++rendering;
  previewTimer = window.setTimeout(() => {
    if (cover) void resolveImage(el<HTMLImageElement>('thumbnail'), note.cover, id);
    if (view === 'edit') return;
    const preview = el('preview');
    try {
      preview.innerHTML = notes.preview(note.body);
      for (const image of preview.querySelectorAll<HTMLImageElement>('img[data-ref]'))
        void resolveImage(image, image.dataset.ref!, id);
    } catch {
      preview.textContent = '暂时无法预览，请检查 Markdown 语法。';
    }
  }, 240);
}
async function resolveImage(image: HTMLImageElement, ref: string, id: number) {
  if (!assetOK(ref)) {
    image.removeAttribute('src');
    image.alt = '远程图片（预览不加载）';
    return;
  }
  if (note.images[ref]) {
    image.src = 'data:image/webp;base64,' + note.images[ref];
    return;
  }
  const entry = cache?.files.get(assetPath(ref));
  if (!entry) {
    image.removeAttribute('src');
    image.alt = '未找到图片';
    return;
  }
  try {
    if (!assets.has(entry.sha)) {
      const bytes = await repo.blob(entry.sha);
      assets.set(entry.sha, URL.createObjectURL(new Blob([bytes], { type: 'image/' + ref.split('.').at(-1) })));
    }
    if (id === rendering) image.src = assets.get(entry.sha)!;
  } catch {
    image.alt = '图片加载失败';
  }
}
async function refresh() {
  cache = await repo.snapshot();
  try {
    const index = await (await fetch(postsURL, { cache: 'no-store' })).json();
    for (const post of index.articles) titles.set(post.id, post.title);
  } catch {
    /* The git tree still has every file name. */
  }
  renderSoon();
}
async function read(info: Remote) {
  const data = notes.parseNote(await repo.read(info), info.slug, info);
  load(data);
}
function row(target: string, title: string, detail: string, job: () => Promise<void>) {
  const b = document.createElement('button'),
    small = document.createElement('small');
  b.className = 'w-row';
  b.textContent = title;
  small.textContent = detail;
  b.append(small);
  b.onclick = () => void run(job);
  el(target).append(b);
}
function openLibrary() {
  el('draft-part').hidden = !local.size;
  el('draft-list').replaceChildren();
  el('post-list').replaceChildren();
  for (const data of local.values()) {
    row('draft-list', data.title || '未命名草稿', data.date + ' · ' + data.slug, async () => {
      load(data);
      dialog('drawer').close();
    });
    const discard = document.createElement('button');
    discard.className = 'w-danger';
    discard.textContent = '舍弃草稿';
    discard.onclick = () =>
      void run(async () => {
        if (!confirm('永久舍弃这份本机草稿和未发布配图？仓库文章不会改变。')) return;
        await vault.discard(data.slug);
        local.delete(data.slug);
        if (note.slug === data.slug) load(notes.create());
        openLibrary();
      });
    el('draft-list').append(discard);
  }
  for (const item of cache?.posts.values() || []) {
    row('post-list', titles.get(item.slug) || item.slug, item.slug + '.' + item.ext, async () => {
      if (
        local.has(item.slug) &&
        !confirm('已有本机草稿。打开仓库版本后，继续编辑会覆盖这份草稿。仍要打开吗？')
      )
        return;
      await read(item);
      dialog('drawer').close();
    });
  }
  if (!cache) el('post-list').textContent = '尚未连接仓库，可刷新或更换 Token。';
  if (!dialog('drawer').open) dialog('drawer').showModal();
}
action('library', async () => {
  await flush();
  openLibrary();
});
action('refresh', async () => {
  await refresh();
  openLibrary();
});
async function newNote() {
  await flush();
  dialog('drawer').close();
  load(notes.create());
  requestAnimationFrame(() => input('title').focus());
}
action('new', newNote);
action('drawer-new', newNote);
action('save', async () => {
  change();
  await flush();
  notify('已保存到本机');
});
document
  .querySelectorAll<HTMLElement>('[data-close]')
  .forEach((b) => (b.onclick = () => b.closest('dialog')!.close()));
button('renew').onclick = () => {
  dialog('drawer').close();
  dialog('replacement').showModal();
};
dialog('replacement').onclose = () => dialog('replacement').querySelector('form')!.reset();
dialog('replacement').querySelector('form')!.onsubmit = (e) => {
  e.preventDefault();
  void run(async () => {
    const token = input('new-token').value.trim();
    await new Repository(token).verify();
    await vault.replaceToken(input('check-pw').value, token);
    repo = new Repository(token);
    dialog('replacement').close();
    await refresh();
    notify('此浏览器已改用新 Token。');
  });
};
action('history', async () => {
  await flush();
  const history = await repo.history(note);
  el('version-list').replaceChildren();
  for (const item of history)
    row(
      'version-list',
      item.commit.message.split('\n')[0],
      new Date(item.commit.author.date).toLocaleString('zh-CN') + ' · ' + item.sha.slice(0, 7),
      async () => {
        if (!confirm('将此版本载入编辑区并替换当前草稿？网站暂不改变。')) return;
        const data = notes.parseNote(await repo.version(note, item.sha), note.slug, {
          slug: note.slug,
          ext: note.ext,
          sha: note.sha,
        });
        load(data);
        dialog('versions').close();
        change();
        await flush();
      },
    );
  dialog('versions').showModal();
});
action('export', async () => {
  const url = URL.createObjectURL(
    new Blob([notes.format(note, true).text], { type: 'text/markdown;charset=utf-8' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = note.slug + '.' + note.ext;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  notify('已导出 Markdown，图片仅保留引用。');
});
function insertText(text: string) {
  if (view === 'preview') setView('edit');
  editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
  change();
  editor.focus();
}
document.querySelectorAll<HTMLElement>('[data-mark]').forEach(
  (b) =>
    (b.onclick = () => {
      const text = editor.value.slice(editor.selectionStart, editor.selectionEnd);
      const marks: Record<string, string> = {
        heading: '\n## ' + (text || '小标题') + '\n',
        bold: '**' + (text || '粗体') + '**',
        quote: '\n> ' + (text || '引用').replaceAll('\n', '\n> ') + '\n',
        code: '\n~~~\n' + text + '\n~~~\n',
      };
      insertText(marks[b.dataset.mark!]);
    }),
);
async function files(items: File[], cover = false) {
  if (!items.length) return;
  const md = items.filter((f) => /\.(md|markdown)$/i.test(f.name));
  if (md.length > 1) throw Error('每次请选择一篇 Markdown 和它的配图。');
  if (md.length) {
    await flush();
    load(
      await notes.importNote(
        md[0],
        items.filter((f) => f !== md[0]),
      ),
    );
    change();
    await flush();
    notify('已作为新手记导入，请核对内容和配图后发布。');
    return;
  }
  const snippets = [];
  for (const file of items) {
    const path = await notes.attach(note, file);
    if (cover) {
      note.cover = path;
      input('alt').value = file.name.replace(/\.[^.]+$/, '');
      change();
      return;
    }
    snippets.push('![' + file.name.replace(/[\[\]\\\r\n]/g, ' ') + '](' + path + ')');
  }
  insertText('\n' + snippets.join('\n\n') + '\n');
}
for (const [id, picker] of [
  ['cover', 'cover-file'],
  ['insert', 'image-files'],
  ['import', 'md-files'],
]) {
  button(id).onclick = () => input(picker).click();
  input(picker).onchange = () => {
    const chosen = Array.from(input(picker).files || []);
    input(picker).value = '';
    void run(() => files(chosen, id === 'cover'));
  };
}
button('remove-cover').onclick = () => {
  note.cover = '';
  input('alt').value = '';
  change();
};
editor.addEventListener('paste', (e) => {
  const images = Array.from(e.clipboardData?.files || []).filter((f) => f.type.startsWith('image/'));
  if (images.length) {
    e.preventDefault();
    void run(() => files(images));
  }
});
studio.ondragover = (e) => e.preventDefault();
studio.ondrop = (e) => {
  e.preventDefault();
  const items = Array.from(e.dataTransfer?.files || []);
  void run(() => files(items));
};
document.addEventListener('keydown', (e) => {
  if (opened && !busy && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
    e.preventDefault();
    button('save').click();
  }
  if (
    e.key === 'Escape' &&
    document.body.classList.contains('focused') &&
    !document.querySelector('dialog[open]')
  )
    button('focus').click();
});

async function track(slug: string, sha: string, commit: string) {
  const task = ++publishing;
  const record = actions + '?query=branch%3Amain';
  notify('已提交 ' + commit.slice(0, 7) + '，等待网站更新。', record);
  for (let i = 0; i < 20; i++) {
    await new Promise((resolve) => setTimeout(resolve, 9000));
    if (!opened || task !== publishing) return;
    try {
      const index = await (await fetch(postsURL + '?rev=' + commit + '&n=' + i, { cache: 'no-store' })).json();
      const found = index.articles.find((p: { id: string }) => p.id === slug);
      if (sha ? found?.sha === sha : !found) {
        notify(
          sha ? '网站已更新。' : '网站已移除手记。',
          sha ? base + '/posts/' + slug + '/' : base + '/',
          sha ? '查看手记' : '回到首页',
        );
        return;
      }
    } catch {
      /* A pending Pages build may briefly serve a stale response. */
    }
  }
  notify('已提交，尚未确认上线。请检查 GitHub Actions。', record);
}
async function publish(remove = false) {
  await flush();
  const data = remove ? null : notes.format(note);
  if (remove) {
    if (
      prompt('从网站删除《' + note.title + '》和对应本机草稿？仓库历史和图片会保留。输入“删除”确认。') !==
      '删除'
    )
      return;
  } else if (!confirm('确定将《' + note.title + '》公开发布到 wanderecho.github.io 吗？')) return;
  const slug = note.slug;
  notify('正在核对仓库并提交…');
  const result = await repo.commit(
    note,
    data?.text ?? null,
    new Map(Object.entries(note.images)),
    data?.refs || [],
  );
  if (remove) {
    cache?.posts.delete(slug);
    load(notes.create());
  } else {
    note.sha = result.sha;
    titles.set(slug, note.title);
    cache?.posts.set(slug, { slug, sha: result.sha, ext: note.ext });
    load(note);
  }
  void track(slug, result.sha, result.commit);
  await vault.discard(slug);
  local.delete(slug);
  el('save-status').textContent = remove ? '新手记' : '已提交 GitHub · ' + result.commit.slice(0, 7);
  try {
    await refresh();
  } catch {
    /* A later refresh retries the listing. */
  }
}
action('publish', () => publish());
action('delete', () => publish(true));
