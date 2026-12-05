// Importa i contenuti dal compilatore nella repo.
//
// Uso: node scripts/import.mjs <export.json> <cartella-immagini>
//
// <export.json> è il file «Esporta tutto» del compilatore: { cycles, settings, series, pages, texts, about, statement, privacy }.
// Cicli e ordine della pagina Work si riscrivono sempre: un cambio d'ordine entra nella PR anche da solo.
// <cartella-immagini> contiene le immagini degli asset del compilatore, una per file,
// con nome uguale all'id dell'asset (es. 4a855361a0a5aff570c24bdac006c433.jpg).
//
// Regole:
// - entra ciò che è «ready» (mai pubblicato) o «modified» (già online, con modifiche);
// - ciò che è «withdraw» viene tolto dal sito;
// - «draft» e «published» non si toccano: nella repo resta l'ultima versione approvata;
// - le immagini vengono ricodificate senza metadati (EXIF, GPS) e con l'orientamento applicato.

import { readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import sharp from 'sharp';

const [exportPath, imagesDir] = process.argv.slice(2);
if (!exportPath || !imagesDir) {
  console.error('Uso: node scripts/import.mjs <export.json> <cartella-immagini>');
  process.exit(1);
}

const ROOT = new URL('../src/content/', import.meta.url).pathname;
const data = JSON.parse(await readFile(exportPath, 'utf8'));
const files = await readdir(imagesDir);
const report = [];
const PUBLISH = new Set(['ready', 'modified']);

/** Trova il file di un asset e lo scrive in `dest` senza metadati. Restituisce il nome del file. */
async function copyImage(assetId, dest, name) {
  const file = files.find((f) => f.startsWith(assetId));
  if (!file) throw new Error(`Immagine mancante per l'asset ${assetId}`);
  const ext = extname(file).toLowerCase() === '.png' ? '.png' : '.jpg';
  const img = sharp(join(imagesDir, file)).rotate(); // applica l'orientamento; i metadati non vengono copiati
  const out = ext === '.png' ? img.png({ compressionLevel: 9 }) : img.jpeg({ quality: 95, mozjpeg: true });
  await out.toFile(join(dest, name + ext));
  return `./${name}${ext}`;
}

const json = (o) => JSON.stringify(o, null, 2) + '\n';
const clean = (s) => String(s ?? '').replace(/\r\n?/g, '\n').trim();
/** Una riga non vuota = un paragrafo; in Markdown i paragrafi sono separati da una riga vuota. */
const toMarkdown = (s) => clean(s).split('\n').map((l) => l.trim()).filter(Boolean).join('\n\n');

async function fresh(dir) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
}

// ---------- cicli: tutti quelli pubblicati (la pagina Work mostra solo quelli con serie) ----------
await mkdir(join(ROOT, 'cycles'), { recursive: true });
for (const [id, c] of Object.entries(data.cycles ?? {})) {
  const path = join(ROOT, 'cycles', `${id}.json`);
  if (c.published === false) { await rm(path, { force: true }); continue; }
  await writeFile(path, json({ title: clean(c.title), tagline: clean(c.tagline), description: clean(c.description), order: c.order ?? 99 }));
}

// ---------- impostazioni della pagina Work ----------
await mkdir(join(ROOT, 'settings'), { recursive: true });
{
  const w = data.settings?.work ?? {};
  await writeFile(join(ROOT, 'settings', 'work.json'), json({ standalone_order: w.standalone_order ?? 1000 }));
}

// ---------- serie ----------
// Formati validi (larghezza e altezza > 0). Un'opera senza formati propri usa quelli della serie.
const cleanFormats = (list) =>
  (list ?? []).filter((f) => f.width > 0 && f.height > 0).map((f) => ({ width: f.width, height: f.height, unit: f.unit || 'cm' }));

// Dati per i social: non compaiono sul sito, li legge l'automatismo della repo luanabagnasco/social.
const socialOf = (s) => ({
  enabled: s.social_enabled !== false,
  text: clean(s.social_text),
  hashtags: clean(s.hashtags),
});

for (const [id, s] of Object.entries(data.series ?? {})) {
  const dir = join(ROOT, 'series', id);
  if (s.status === 'withdraw') { await rm(dir, { recursive: true, force: true }); report.push(`ritirata: serie ${id}`); continue; }
  // Serie già pubblicata e presente nell'export: si aggiornano solo dati social e crediti, senza toccare testi e immagini.
  if (s.status === 'published' && existsSync(join(dir, 'series.json'))) {
    const cur = JSON.parse(await readFile(join(dir, 'series.json'), 'utf8'));
    const src = new Map((s.works ?? []).map((w) => [w.key, w]));
    const next = {
      ...cur,
      credit_note: clean(s.credit_note),
      social: socialOf(s),
      works: cur.works.map((w) => {
        const o = src.get(w.key) ?? {};
        return { ...w, social: o.social !== false, credit: clean(o.credit), source_url: clean(o.source_url) };
      }),
    };
    if (JSON.stringify(next) !== JSON.stringify(cur)) {
      await writeFile(join(dir, 'series.json'), json(next));
      report.push(`dati social e crediti: serie ${id}`);
    }
    continue;
  }
  if (!PUBLISH.has(s.status)) continue;
  await fresh(dir);
  const works = [];
  for (const w of s.works ?? []) {
    works.push({
      key: w.key,
      title: clean(w.title),
      year: w.year ?? null,
      image: await copyImage(w.image, dir, w.key),
      alt: clean(w.alt),
      cover: !!w.cover,
      medium: clean(w.medium),
      technique: clean(w.technique),
      location: clean(w.location),
      formats: cleanFormats(w.formats),
      social: w.social !== false,
      credit: clean(w.credit),
      source_url: clean(w.source_url),
    });
  }
  await writeFile(join(dir, 'series.json'), json({
    title: clean(s.title),
    cycle: s.cycle ?? '',
    order: s.order ?? 999,
    year_start: s.year_start,
    year_end: s.year_end ?? null,
    ongoing: !!s.ongoing,
    location: clean(s.location),
    technique: clean(s.technique),
    medium: clean(s.medium),
    formats: cleanFormats(s.formats),
    edition: clean(s.edition),
    works_total: s.works_total,
    tagline: clean(s.tagline),
    description: clean(s.description),
    count_note: clean(s.count_note),
    credit_note: clean(s.credit_note),
    status: 'published',
    social: socialOf(s),
    works,
  }));
  report.push(`serie: ${id} (${works.length} opere)`);
}

// ---------- progetti ----------
for (const [id, p] of Object.entries(data.pages ?? {})) {
  const dir = join(ROOT, 'projects', id);
  if (p.status === 'withdraw') { await rm(dir, { recursive: true, force: true }); report.push(`ritirato: progetto ${id}`); continue; }
  if (!PUBLISH.has(p.status)) continue;
  await fresh(dir);
  const images = [];
  for (const [i, im] of (p.images ?? []).entries()) {
    images.push({ image: await copyImage(im.image, dir, `image-${i + 1}`), alt: clean(im.alt), caption: clean(im.caption) });
  }
  await writeFile(join(dir, 'project.json'), json({
    title: clean(p.title),
    nav_label: clean(p.nav_label) || clean(p.title),
    order: p.order ?? 99,
    body: clean(p.body),
    url: clean(p.url),
    url_label: clean(p.url_label),
    status: 'published',
    images,
    instances: (p.instances ?? [])
      .map((x) => ({ start: clean(x.start), end: clean(x.end), city: clean(x.city), event: clean(x.event), space: clean(x.space) }))
      .filter((x) => x.start && x.city && x.event),
  }));
  report.push(`progetto: ${id} (${images.length} immagini, ${(p.instances ?? []).length} istanze)`);
}

// ---------- testi di Research ----------
await mkdir(join(ROOT, 'texts'), { recursive: true });
for (const [id, t] of Object.entries(data.texts ?? {})) {
  const path = join(ROOT, 'texts', `${id}.md`);
  if (t.status === 'withdraw') { await rm(path, { force: true }); report.push(`ritirato: testo ${id}`); continue; }
  if (!PUBLISH.has(t.status)) continue;
  // Frontmatter in YAML con valori in formato JSON (sottoinsieme valido di YAML).
  const fm = {
    title: clean(t.title), year: t.year, tags: t.tags ?? [], epigraph: clean(t.epigraph),
    epigraph_author: clean(t.epigraph_author), summary: clean(t.summary), link: clean(t.link), status: 'published',
  };
  const head = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  await writeFile(path, `---\n${head}\n---\n\n${toMarkdown(t.body)}\n`);
  report.push(`testo: ${id}`);
}

// ---------- About ----------
const about = data.about?.main;
if (PUBLISH.has(about?.status)) {
  await mkdir(join(ROOT, 'about'), { recursive: true });
  const rows = (list, keys) => (list ?? []).map((r) => Object.fromEntries(keys.map((k) => [k, k === 'year' ? r[k] : clean(r[k])])));
  await writeFile(join(ROOT, 'about', 'about.json'), json({
    bio: clean(about.bio),
    email: clean(about.email),
    instagram: clean(about.instagram),
    status: 'published',
    exhibitions: rows(about.exhibitions, ['year', 'title', 'type', 'venue', 'city']),
    awards: rows(about.awards, ['year', 'award', 'city', 'result', 'work']),
    publications: rows(about.publications, ['year', 'citation', 'url']),
  }));
  report.push('about');
} else if (!existsSync(join(ROOT, 'about', 'about.json'))) {
  console.warn('Attenzione: About non è ancora pubblicata.');
}

// ---------- Statement ----------
// Pagina singola come About: si pubblica e si modifica, non si ritira.
const statement = data.statement?.main;
if (PUBLISH.has(statement?.status)) {
  await mkdir(join(ROOT, 'statement'), { recursive: true });
  const fm = { epigraph: clean(statement.epigraph), epigraph_author: clean(statement.epigraph_author), status: 'published' };
  const head = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  await writeFile(join(ROOT, 'statement', 'statement.md'), `---\n${head}\n---\n\n${toMarkdown(statement.body)}\n`);
  report.push('statement');
}

// ---------- Privacy ----------
// Pagina singola, linkata dal piè di pagina: si pubblica e si modifica, non si ritira.
const privacy = data.privacy?.main;
if (PUBLISH.has(privacy?.status)) {
  await mkdir(join(ROOT, 'privacy'), { recursive: true });
  const fm = { updated: clean(privacy.updated), status: 'published' };
  const head = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
  await writeFile(join(ROOT, 'privacy', 'privacy.md'), `---\n${head}\n---\n\n${toMarkdown(privacy.body)}\n`);
  report.push('privacy');
}

console.log(report.length ? report.join('\n') : 'Niente da importare: nessun contenuto «ready», «modified» o «withdraw».');
