import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://sherlock2020388.github.io',
  build: { format: 'directory' },
  markdown: { shikiConfig: { theme: 'github-light' } },
});
