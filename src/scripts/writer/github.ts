const origin = 'https://api.github.com';
const repo = '/repos/WanderEcho/wanderecho.github.io';
const directory = 'src/content/posts/';
const utf8 = new TextEncoder();
export const slugOK = (slug: string) =>
  /^[a-z0-9][a-z0-9_-]{0,119}$/.test(slug) && !/^(con|aux|nul|prn|com\d|lpt\d|index)$/.test(slug);
export const assetOK = (path: string) =>
  /^\.\.\/\.\.\/assets\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(webp|png|jpe?g|gif|avif)$/i.test(path);
export const assetPath = (ref: string) => 'src/' + ref.slice(6);
export const notePath = (slug: string, ext: string) => directory + slug + '.' + ext;
export interface Entry {
  path: string;
  type: string;
  sha: string;
  size?: number;
}
export interface Remote {
  slug: string;
  ext: 'md' | 'mdx';
  sha: string;
}
export interface Snapshot {
  head: string;
  tree: string;
  files: Map<string, Entry>;
  posts: Map<string, Remote>;
}
export interface Version {
  sha: string;
  commit: { message: string; author: { date: string } };
}
type ObjectId = { sha: string };
type Change = { type: 'blob'; mode: '100644'; path: string; sha: string | null };

export function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 16384) binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(binary);
}
function decode(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
function message(code: number) {
  if (code === 401) return 'Token 无效或已过期，请重新填写或在手记库中更换。';
  if (code === 403 || code === 404)
    return 'GitHub 拒绝访问或未找到文件，请检查仓库授权、Contents 权限和请求限额。';
  if (code === 409 || code === 422) return '仓库版本或分支规则有变，未强制覆盖。请刷新列表后重新核对。';
  return 'GitHub 请求失败（' + code + '），请核对线上版本后再试。';
}

export class Repository {
  constructor(private token: string) {}
  private async request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const response = await fetch(origin + path, {
      method,
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(45000),
      headers: {
        Authorization: 'Bearer ' + this.token,
        Accept: 'application/vnd.github+json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }).catch(() => {
      throw Error('无法连接 GitHub。若刚才正在提交，请先刷新核对是否已更新。');
    });
    if (!response.ok) throw Error(message(response.status));
    return response.json();
  }
  async verify() {
    if (!/^github_pat_[A-Za-z0-9_]+$/.test(this.token))
      throw Error('请使用 GitHub 细粒度 Token（github_pat_ 开头）。');
    const [user, repository] = await Promise.all([
      this.request<{ id: number }>('/user'),
      this.request<{ owner: { id: number }; permissions?: { push: boolean } }>(repo),
    ]);
    if (!user.id || repository.owner.id !== user.id || repository.permissions?.push === false)
      throw Error('请使用博客仓库所有者 WanderEcho 的 Token。');
  }
  async snapshot(): Promise<Snapshot> {
    const latest = await this.request<{ sha: string; commit: { tree: ObjectId } }>(repo + '/commits/main');
    const tree = latest.commit.tree.sha;
    const result = await this.request<{ tree: Entry[]; truncated: boolean }>(
      repo + '/git/trees/' + tree + '?recursive=1',
    );
    if (result.truncated) throw Error('仓库文件列表不完整，已停止操作。');
    const files = new Map<string, Entry>(),
      posts = new Map<string, Remote>();
    for (const item of result.tree) {
      if (item.type !== 'blob') continue;
      files.set(item.path, item);
      const m = item.path.match(/^src\/content\/posts\/([a-z0-9_-]+)\.(mdx?)$/);
      if (m && slugOK(m[1])) posts.set(m[1], { slug: m[1], ext: m[2] as Remote['ext'], sha: item.sha });
    }
    return { head: latest.sha, tree, files, posts };
  }
  async blob(sha: string) {
    if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('文件版本无效。');
    const result = await this.request<{ content: string; encoding: string }>(repo + '/git/blobs/' + sha);
    if (result.encoding !== 'base64') throw Error('文件格式不受支持。');
    return decode(result.content);
  }
  async read(note: Remote) {
    return new TextDecoder('utf-8', { fatal: true }).decode(await this.blob(note.sha));
  }
  async history(note: Remote) {
    return this.request<Version[]>(
      repo + '/commits?sha=main&per_page=30&path=' + encodeURIComponent(notePath(note.slug, note.ext)),
    );
  }
  async version(note: Remote, sha: string) {
    const file = await this.request<{ content: string }>(
      repo + '/contents/' + notePath(note.slug, note.ext) + '?ref=' + encodeURIComponent(sha),
    );
    return new TextDecoder('utf-8', { fatal: true }).decode(decode(file.content));
  }
  // Build a single commit containing every image and the post. Never force-push.
  async commit(note: Remote, text: string | null, images: Map<string, string>, refs: string[]) {
    const { slug, ext, sha } = note;
    if (!slugOK(slug) || !['md', 'mdx'].includes(ext) || (!sha && text === null)) throw Error('手记地址无效。');
    const current = await this.snapshot();
    const old = current.posts.get(slug);
    if (sha ? old?.sha !== sha || old.ext !== ext : !!old)
      throw Error('其他设备已修改或删除这篇文章，或地址已被使用。草稿已保留。请先导出，再打开仓库最新版核对。');
    const changes: Change[] = [];
    const upload = async (path: string, content: string) => {
      const blob = await this.request<ObjectId>(repo + '/git/blobs', 'POST', { content, encoding: 'base64' });
      changes.push({ type: 'blob', mode: '100644', path, sha: blob.sha });
      return blob.sha;
    };
    const path = notePath(slug, ext);
    let next = '';
    if (text !== null) {
      for (const ref of refs) {
        if (!assetOK(ref)) throw Error('图片路径无效。');
        const file = assetPath(ref);
        if (current.files.has(file)) continue;
        const bytes = images.get(ref);
        if (
          !bytes ||
          !ref.startsWith('../../assets/uploads/' + slug + '/') ||
          !/^([a-f0-9]{32})\.webp$/.test(ref.split('/').at(-1)!)
        )
          throw Error('缺少图片 ' + ref + '，请重新插入。');
        await upload(file, bytes);
      }
      next = await upload(path, toBase64(utf8.encode(text)));
      if (next === sha && changes.length === 1) return { sha: next, commit: current.head };
    } else changes.push({ type: 'blob', mode: '100644', path, sha: null });
    const tree = await this.request<ObjectId>(repo + '/git/trees', 'POST', {
      base_tree: current.tree,
      tree: changes,
    });
    const commit = await this.request<ObjectId>(repo + '/git/commits', 'POST', {
      message: (text === null ? '删除' : sha ? '更新' : '发布') + '手记 ' + slug,
      tree: tree.sha,
      parents: [current.head],
    });
    await this.request(repo + '/git/refs/heads/main', 'PATCH', { sha: commit.sha, force: false });
    return { sha: next, commit: commit.sha };
  }
}
