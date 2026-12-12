import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { APIRoute } from 'astro';
import { publishedPosts } from '../lib/posts';

// The Android client checks the Git blob, not just HTTP 200 for an older article.
export const GET: APIRoute = async () => {
  const articles = await Promise.all((await publishedPosts()).map(async post => {
    if (!post.filePath) throw new Error('Missing file for ' + post.id);
    const data = await readFile(post.filePath);
    const sha = createHash('sha1').update('blob ' + data.length + '\0').update(data).digest('hex');
    return { id: post.id, sha, title: post.data.title, date: post.data.pubDate, tags: post.data.tags };
  }));
  return Response.json({ version: 1, articles });
};
