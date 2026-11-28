// Controlli dopo la build, senza dipendenze:
// 1. ogni link interno porta a una pagina o a un file esistente;
// 2. le immagini pubblicate non contengono metadati EXIF/GPS;
// 3. i testi pubblici non contengono le formule da evitare.
// Uso: npm run build && npm run check

import { readFile, readdir, stat } from 'node:fs/promises';
import { join, extname } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const CONTENT = new URL('../src/content/', import.meta.url).pathname;
const errors = [];

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    out.push(...(e.isDirectory() ? await walk(p) : [p]));
  }
  return out;
}
const exists = async (p) => stat(p).then(() => true, () => false);

const files = await walk(DIST);

// 1. link interni
for (const f of files.filter((f) => f.endsWith('.html'))) {
  const html = await readFile(f, 'utf8');
  for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const target = url.endsWith('/') ? join(DIST, url, 'index.html') : join(DIST, url);
    if (!(await exists(target))) errors.push(`Link interrotto in ${f.replace(DIST, '/')}: ${url}`);
  }
  for (const [, set] of html.matchAll(/srcset="([^"]+)"/g)) {
    for (const part of set.split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url.startsWith('/') && !(await exists(join(DIST, url)))) errors.push(`Immagine mancante in ${f.replace(DIST, '/')}: ${url}`);
    }
  }
}

// 2. metadati nelle immagini
for (const f of files.filter((f) => ['.jpg', '.jpeg', '.png', '.webp', '.avif'].includes(extname(f)))) {
  const buf = await readFile(f);
  if (buf.includes(Buffer.from('Exif\0\0')) || buf.includes(Buffer.from('GPSInfo'))) errors.push(`Metadati EXIF in ${f.replace(DIST, '/')}`);
}

// 3. formule da evitare nei testi pubblici (stesse regole del compilatore)
const RULES = [
  [/\bgenerative?\b/i, '«generative»'],
  [/\bnot\b[^.;:\n]{0,60}\bbut\b/i, '«not … but …»'],
  [/\binstead of\b/i, '«instead of»'],
  [/\brather than\b/i, '«rather than»'],
  [/\b(Claude|Photoshop|Lightroom|Auto ?Tone|Auto ?Color|Processing|Stable Diffusion)\b|\.py\b/, 'nome di uno strumento'],
  [/\b(unexplored|first ever|unprecedented|never before)\b/i, 'pretesa di primato'],
];
const warnings = [];
for (const f of (await walk(CONTENT)).filter((f) => f.endsWith('.json') || f.endsWith('.md'))) {
  const text = await readFile(f, 'utf8');
  for (const [re, label] of RULES) {
    const m = text.match(re);
    if (m) warnings.push(`${f.replace(CONTENT, 'src/content/')}: ${label} («${m[0]}»)`);
  }
}

if (warnings.length) console.log('Testi da rivedere (avviso):\n  ' + warnings.join('\n  '));
if (errors.length) {
  console.error('Errori:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log(`Controlli superati: ${files.length} file.`);
