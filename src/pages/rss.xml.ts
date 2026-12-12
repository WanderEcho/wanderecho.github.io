import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { site } from '../config/site';
import { postUrl, publishedPosts } from '../lib/posts';

export async function GET(context: APIContext) {
  return rss({
    title: site.title, description: site.description, site: context.site!,
    items: (await publishedPosts()).map(post => ({
      title: post.data.title, description: post.data.description, pubDate: post.data.pubDate,
      categories: post.data.tags, link: postUrl(post)
    })), customData: '<language>' + site.language + '</language>'
  });
}
