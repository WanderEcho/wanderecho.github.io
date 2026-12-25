import { parse } from 'yaml';
import { unified } from 'unified';
import parseMarkdown from 'remark-parse';
import gfm from 'remark-gfm';
import math from 'remark-math';
import mdx from 'remark-mdx';
import html from 'remark-rehype';
import katex from 'rehype-katex';
import highlight from 'rehype-highlight';
import stringify from 'rehype-stringify';
import { visit } from 'unist-util-visit';
import { assetOK, slugOK, toBase64, type Remote } from './github';

export interface Note extends Remote {
  title: string;
  description: string;
  date: string;
  tags: string;
  minutes: string;
  body: string;
  cover: string;
  alt: string;
  images: Record<string, string>;
}
export function create(): Note {
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  return {
    slug: 'note-' + date.replaceAll('-', '') + '-' + crypto.randomUUID().slice(0, 6),
    ext: 'md',
    sha: '',
    title: '',
    description: '',
    date,
    tags: '',
    minutes: '',
    body: '',
    cover: '',
    alt: '',
    images: {},
  };
}

export function parseNote(raw: string, filename: string, remote?: Remote): Note {
  const note = create();
  let body = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = body.match(/^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/);
  let meta: Record<string, unknown> = {};
  if (head) {
    try {
      meta = parse(head[1], { maxAliasCount: 12 }) || {};
    } catch {
      throw Error('文首 YAML 无法解析，请检查引号和缩进。');
    }
    if (typeof meta !== 'object' || Array.isArray(meta)) throw Error('文首信息应为 YAML 键值。');
    body = body.slice(head[0].length).replace(/^\n/, '');
  }
  if (
    remote &&
    (!head ||
      meta.draft ||
      Object.keys(meta).some(
        (k) =>
          !['title', 'pubDate', 'tags', 'description', 'cover', 'coverAlt', 'readingMinutes', 'draft'].includes(
            k,
          ),
      ))
  )
    throw Error('原文有自定义字段或草稿标记，请在仓库中编辑以保留全部信息。');
  const heading = body.match(/^\s*#\s+([^\n]+)/);
  if (!remote && heading && !meta.title) body = body.slice(heading[0].length).trimStart();
  return {
    ...note,
    ...remote,
    body,
    title: String(meta.title || heading?.[1] || filename.replace(/\.(md|markdown)$/i, '')),
    date: String(meta.pubDate || meta.date || note.date).slice(0, 10),
    tags: [meta.tags || ''].flat().join('，'),
    description: String(meta.description || meta.summary || ''),
    minutes: String(meta.readingMinutes || ''),
    cover: String(meta.cover || ''),
    alt: String(meta.coverAlt || ''),
  };
}

const reader = unified().use(parseMarkdown).use(gfm).use(math);
const mdxReader = reader().use(mdx);
const renderer = reader()
  .use(html)
  .use(katex, { trust: false, maxExpand: 500, maxSize: 30 })
  .use(highlight)
  .use(stringify);

// The renderer never evaluates raw HTML or MDX. Only locally resolved image URLs are loaded.
export function preview(body: string) {
  const tree = renderer.runSync(reader.parse(body));
  visit(tree, 'element', (node) => {
    if (node.tagName === 'img') {
      node.properties['data-ref'] = String(node.properties.src || '');
      delete node.properties.src;
    }
    if (node.tagName === 'a') delete node.properties.href;
  });
  return renderer.stringify(tree);
}

export function format(n: Note, exportOnly = false) {
  const title = n.title.trim(),
    body = n.body.trimEnd();
  const tags = [
    ...new Set(
      n.tags
        .split(/[,，、\n]/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
  const short = body
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/[\s#>*_]+/g, ' ')
    .trim();
  const desc =
    n.description.trim() || Array.from(short).slice(0, 86).join('') + (short.length > 86 ? '…' : '') || title;
  const refs = new Set<string>();
  if (!exportOnly) {
    if (!title || !body.trim()) throw Error('请填写标题和正文。');
    if (!slugOK(n.slug) || !['md', 'mdx'].includes(n.ext)) throw Error('文件名不符合要求。');
    if (
      !/^\d{4}-\d\d-\d\d$/.test(n.date) ||
      !Number.isFinite(Date.parse(n.date)) ||
      new Date(n.date).toISOString().slice(0, 10) !== n.date
    )
      throw Error('请填写有效日期。');
    if (tags.some((t) => /[\\/?#%]/.test(t) || t === '.' || t === '..'))
      throw Error('请删除标签里的斜杠、问号、井号、百分号或无效路径。');
    if (n.minutes && (!Number.isSafeInteger(+n.minutes) || +n.minutes < 1)) throw Error('阅读时间须为正整数。');
    if (n.cover) {
      if (!assetOK(n.cover) || !n.alt.trim()) throw Error('请重新选择封面并补充封面说明。');
      refs.add(n.cover);
    }
    let tree;
    try {
      tree = (n.ext === 'mdx' ? mdxReader : reader).parse(body);
    } catch {
      throw Error('MDX 语法无法解析，请检查括号、公式或标签。');
    }
    const definitions = new Map<string, string>();
    visit(tree, 'definition', (d) => {
      definitions.set(d.identifier, d.url);
    });
    visit(tree, (node) => {
      if (node.type.startsWith('mdx') || (node.type === 'html' && !/^<br\s*\/?>$/i.test(node.value.trim())))
        throw Error('请使用纯 Markdown。HTML、JSX 或脚本示例需要放入代码块。');
      if (
        'url' in node &&
        typeof node.url === 'string' &&
        /^[a-z][\w+.-]*:/i.test(node.url.replace(/[\u0000-\u0020]/g, '')) &&
        !/^(https?:|mailto:)/i.test(node.url)
      )
        throw Error('请移除不受支持的网址或本地路径。');
      const ref =
        node.type === 'image'
          ? node.url
          : node.type === 'imageReference'
            ? definitions.get(node.identifier)
            : undefined;
      if (ref !== undefined && !/^https:\/\//i.test(ref)) {
        if (!assetOK(ref)) throw Error('找不到配图 ' + ref + '，请与 Markdown 一起导入或在正文重新插图。');
        refs.add(ref);
      }
    });
  }
  const lines = [
    '---',
    'title: ' + JSON.stringify(title),
    'description: ' + JSON.stringify(desc),
    'pubDate: ' + n.date,
    'tags: ' + JSON.stringify(tags),
  ];
  if (n.cover) lines.push('cover: ' + JSON.stringify(n.cover), 'coverAlt: ' + JSON.stringify(n.alt.trim()));
  if (n.minutes) lines.push('readingMinutes: ' + Number(n.minutes));
  lines.push('draft: ' + exportOnly, '---', '', body, '');
  const text = lines.join('\n');
  if (!exportOnly && new TextEncoder().encode(text).length > 700000)
    throw Error('手记超过 700 KB，请拆分后发布。');
  return { text, refs: [...refs] };
}

export async function attach(n: Note, file: File) {
  if (!/^image\/(png|jpeg|webp|avif|gif)$/i.test(file.type))
    throw Error('请使用 JPG、PNG、WebP、AVIF 或 GIF 图片。');
  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas'),
    scale = Math.min(1, 2000 / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.86));
  if (!blob || blob.type !== 'image/webp') throw Error('此浏览器无法转换 WebP 图片，请使用新版 Chrome。');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
    .slice(0, 16)
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
  const path = '../../assets/uploads/' + n.slug + '/' + hash + '.webp';
  n.images[path] = toBase64(bytes);
  return path;
}

export async function importNote(file: File, pictures: File[]) {
  const n = parseNote(await file.text(), file.name);
  const files = new Map<string, File>();
  for (const image of pictures) {
    if (files.has(image.name)) throw Error('有多张同名配图，请重命名后再试。');
    files.set(image.name, image);
  }
  const refs = new Set([n.cover]);
  visit(reader.parse(n.body), (node) => {
    if (node.type === 'image' || node.type === 'definition') refs.add(node.url);
  });
  for (const ref of refs) {
    if (!ref || /^https?:/i.test(ref)) continue;
    const name = decodeURIComponent(ref.split(/[\\/]/).at(-1)!);
    const image = files.get(name);
    if (!image) continue;
    const path = await attach(n, image);
    if (n.cover === ref) {
      n.cover = path;
      n.alt ||= name;
    }
    n.body = n.body
      .replaceAll('](' + ref + ')', '](' + path + ')')
      .replaceAll('](<' + ref + '>)', '](' + path + ')')
      .replaceAll(']: ' + ref, ']: ' + path);
  }
  return n;
}
