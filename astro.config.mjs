// @ts-check
import { defineConfig } from 'astro/config';

// Sito statico: solo HTML e CSS, nessun JavaScript lato browser.
export default defineConfig({
  // Indirizzo principale: www (il dominio nudo luanabagnasco.ch inoltra qui, impostato su Swizzonic).
  site: 'https://www.luanabagnasco.ch',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    // Fogli di stile sempre esterni: permette una Content-Security-Policy senza 'unsafe-inline'.
    inlineStylesheets: 'never',
  },
  compressHTML: true,
});
