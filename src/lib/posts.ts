import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../config/site';

export type Post = CollectionEntry<'posts'>;
export const href = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\/+/, '');
export const postUrl = (post: Post) => href('/posts/' + encodeURIComponent(post.id) + '/');
export const tagUrl = (tag: string) => href('/tags/' + encodeURIComponent(tag) + '/');

export async function publishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}

export function tagCounts(posts: Post[]) {
  const counts = new Map<string, number>();
  for (const post of posts) for (const tag of new Set(post.data.tags)) counts.set(tag, (counts.get(tag) || 0) + 1);
  return [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh'));
}

export function readingTime(post: Post) {
  if (post.data.readingMinutes) return post.data.readingMinutes;
  const body = (post.body || '').replace(/!\[[^\]]*\]\([^)]+\)|<[^>]+>/g, '');
  const han = body.match(/\p{Script=Han}/gu)?.length || 0;
  const words = body.match(/[A-Za-z0-9]+/g)?.length || 0;
  return Math.max(1, Math.ceil(han / 320 + words / 210));
}

export const dateLabel = (date: Date) => new Intl.DateTimeFormat('zh-CN', {
  timeZone: site.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date).replaceAll('/', '.');
export const yearOf = (date: Date) => dateLabel(date).slice(0, 4);
