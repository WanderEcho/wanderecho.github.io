import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwind from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { site } from './src/config/site.ts';

// CommonMark can leave paired bold markers as text next to Chinese punctuation.
// Only recover literal pairs in prose, preserving escaped examples, math and code.
function remarkChineseBold() {
  return (tree, file) => {
    const source = String(file);
    function visit(node) {
      if (!node.children) return;
      if (node.type !== 'paragraph') return node.children.forEach(visit);
      node.children = node.children.flatMap(child => {
        if (child.type !== 'text' || !child.value.includes('**') || !child.position) return child;
        const raw = source.slice(child.position.start.offset, child.position.end.offset);
        if (raw.includes('\\*')) return child;
        const parts = child.value.split(/(?<!\*)\*\*([^*\n]+)\*\*(?!\*)/g);
        return parts.map((value, i) => {
          if (i % 2 === 0) return { type: 'text', value };
          if (!/[\p{Script=Han}，。？！：；、“”（）]/u.test(value))
            return { type: 'text', value: '**' + value + '**' };
          return { type: 'strong', children: [{ type: 'text', value }] };
        });
      });
    }
    visit(tree);
  };
}

export default defineConfig({
  site: process.env.SITE_URL || site.url,
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwind()] },
  markdown: {
    remarkPlugins: [remarkMath, remarkChineseBold],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { theme: 'github-light' }
  }
});
