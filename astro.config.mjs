// @ts-check
import { defineConfig } from 'astro/config';

// Sito statico: solo HTML e CSS, nessun JavaScript lato browser.
export default defineConfig({
  site: 'https://luanabagnasco.ch',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // Fogli di stile sempre esterni: permette una Content-Security-Policy senza 'unsafe-inline'.
    inlineStylesheets: 'never',
  },
  compressHTML: true,
});
