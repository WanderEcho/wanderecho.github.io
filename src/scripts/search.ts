interface Hit { url: string; meta: { title?: string }; excerpt: string; sub_results?: {title:string; url:string}[] }
interface Engine { search: (q:string)=>Promise<{results:{data:()=>Promise<Hit>}[]}> }
interface DevPost { title:string; url:string; text:string; description:string }

const panel = document.querySelector<HTMLElement>('#search-panel')!;
const input = document.querySelector<HTMLInputElement>('#query')!;
const searchStatus = document.querySelector<HTMLElement>('#search-status')!;
const results = document.querySelector<HTMLElement>('#results')!;
const fallback = document.querySelector<HTMLElement>('#search-fallback')!;
const clear = document.querySelector<HTMLButtonElement>('.clear-search')!;
let engine: Promise<Engine> | undefined;
let generation = 0;
let timer: ReturnType<typeof setTimeout>;

function display(hit: Hit, preview: boolean) {
  const item = document.createElement('article');
  item.className = 'search-hit';
  const heading = document.createElement('h2');
  const link = document.createElement('a');
  link.href = hit.url;
  link.textContent = hit.meta.title || '阅读文章';
  heading.append(link);
  const excerpt = document.createElement('p');
  if (preview) excerpt.textContent = hit.excerpt;
  else {
    const parsed = new DOMParser().parseFromString(hit.excerpt, 'text/html');
    parsed.body.childNodes.forEach(node => {
      if (node.nodeName === 'MARK') {
        const mark = document.createElement('mark');
        mark.textContent = node.textContent;
        excerpt.append(mark);
      } else excerpt.append(document.createTextNode(node.textContent || ''));
    });
  }
  item.append(heading, excerpt);
  for (const sub of (hit.sub_results || []).filter(s => s.url.includes('#')).slice(0,3)) {
    const anchor = document.createElement('a');
    anchor.className = 'chapter-hit';
    anchor.href = sub.url;
    anchor.textContent = sub.title;
    item.append(anchor);
  }
  return item;
}

async function search(id: number, query:string) {
  if (!query || id !== generation) return;
  try {
    let hits: Hit[];
    const preview = Boolean(panel.dataset.devIndex);
    if (preview) {
      const posts: DevPost[] = JSON.parse(panel.dataset.devIndex!);
      hits = posts.filter(p => (p.title + p.description + p.text).toLowerCase().includes(query.toLowerCase()))
        .map(p=>({url:p.url, meta:{title:p.title}, excerpt:p.description}));
    } else {
      const url = panel.dataset.engine!;
      engine ||= import(/* @vite-ignore */ url) as Promise<Engine>;
      const response = await (await engine).search(query);
      if (id !== generation) return;
      hits = await Promise.all(response.results.map(result => result.data()));
    }
    if (id !== generation) return;
    searchStatus.textContent = hits.length ? '找到 ' + hits.length + ' 篇手记' : '没有找到相关手记，试试更短的关键词。';
    fallback.hidden = hits.length > 0;
    results.replaceChildren(...hits.map(hit=>display(hit,preview)));
  } catch {
    if (id !== generation) return;
    engine = undefined;
    searchStatus.textContent = '搜索索引暂时无法加载，请重试，或从归档浏览。';
    fallback.hidden = false;
  }
}

function schedule(immediate = false) {
  const query = input.value.trim();
  const id = ++generation;
  clearTimeout(timer);
  const url = new URL(location.href);
  if (query) url.searchParams.set('q', query);
  else url.searchParams.delete('q');
  history.replaceState(null, '', url);
  clear.hidden = !input.value;
  results.replaceChildren();
  fallback.hidden = Boolean(query);
  searchStatus.textContent = query ? '正在查找…' : '';
  if (immediate) void search(id,query);
  else timer = setTimeout(()=>void search(id,query), 170);
}
input.value = new URL(location.href).searchParams.get('q') || '';
input.addEventListener('input', event => { if (!(event as InputEvent).isComposing) schedule(); });
input.addEventListener('compositionend', () => schedule());
input.form?.addEventListener('submit', e => { e.preventDefault(); schedule(true); });
clear.addEventListener('click', () => { input.value = ''; schedule(true); input.focus(); });
schedule(true);
