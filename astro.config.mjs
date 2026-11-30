// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { SITE } from './src/config.ts';

export default defineConfig({
  site: SITE.url,
  integrations: [mdx(), sitemap({ filter: (page) => !page.endsWith('/404/') })],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // Never inline PDFs as data: URLs, however small; they must be real downloadable files.
      assetsInlineLimit: (file) => (file.endsWith('.pdf') ? false : undefined),
    },
  },
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
});
