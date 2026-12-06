import { defineConfig } from 'astro/config';

// Static site: every page is plain HTML, so it stays up even if a later build fails.
export default defineConfig({
  site: 'https://kindanimalsanctuary.com',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
});
