import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://texasrootsfredericksburg.com',
  trailingSlash: 'ignore',
  output: 'static', // pages are pre-built; booking endpoints opt out with `prerender = false`
  adapter: netlify({ imageCDN: false }), // images optimized at build, served from our own /static path
  build: { assets: 'static', inlineStylesheets: 'auto', format: 'file' }, // /faq serves faq.html directly (no redirect to /faq/)
  scopedStyleStrategy: 'class',
  devToolbar: { enabled: false },
  compressHTML: true,
  vite: { plugins: [tailwindcss()] },
});
