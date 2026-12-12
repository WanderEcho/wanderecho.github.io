import type { APIContext } from 'astro';
import { href } from '../lib/posts';
export function GET({site}: APIContext) {
  return new Response('User-agent: *\nAllow: /\nSitemap: ' + new URL(href('/sitemap-index.xml'),site) + '\n');
}
