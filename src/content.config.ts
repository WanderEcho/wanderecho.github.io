import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/posts' }),
  schema: ({ image }) => z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    pubDate: z.coerce.date(),
    tags: z.array(z.string().trim().min(1).refine(tag => !/[\\/?#%]/.test(tag) && tag !== '.' && tag !== '..', '标签应为单个 URL 路径段')).default([]),
    cover: image().optional(),
    coverAlt: z.string().optional(),
    readingMinutes: z.number().int().positive().optional(),
    draft: z.boolean().default(false)
  }).refine(post => !post.cover || Boolean(post.coverAlt?.trim()), {
    message: '有封面的文章需要填写 coverAlt。', path: ['coverAlt']
  })
});
export const collections = { posts };
