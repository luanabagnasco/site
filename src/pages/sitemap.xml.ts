import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getImage } from 'astro:assets';
import { allTags, sortedTexts, tagSlug } from '../lib/texts';

// Sitemap generata in build, senza dipendenze: pagine e, per serie e opere, le immagini (estensione image di Google).
export const GET: APIRoute = async ({ site }) => {
  const series = await getCollection('series');
  const projects = await getCollection('projects');
  const texts = await sortedTexts();
  const hasStatement = (await getCollection('statement')).length > 0;
  const hasPrivacy = (await getCollection('privacy')).length > 0;
  // Immagini delle pagine di serie (tutte le opere) e delle pagine d'opera (l'opera), nella versione JPEG da 1600 px.
  const images = new Map<string, string[]>();
  for (const s of series) {
    const urls: string[] = [];
    for (const w of s.data.works) {
      const img = new URL((await getImage({ src: w.image, width: 1600, format: 'jpg' })).src, site).href;
      images.set(`/work/${s.id}/${w.key}/`, [img]);
      urls.push(img);
    }
    images.set(`/work/${s.id}/`, urls);
  }
  const paths = [
    '/',
    ...series.flatMap((s) => [`/work/${s.id}/`, ...s.data.works.map((w) => `/work/${s.id}/${w.key}/`)]),
    ...projects.map((p) => `/projects/${p.id}/`),
    ...(texts.length ? ['/research/'] : []),
    ...texts.map((t) => `/research/${t.id}/`),
    ...allTags(texts).map((t) => `/research/tag/${tagSlug(t)}/`),
    ...(hasStatement ? ['/statement/'] : []),
    '/about/',
    ...(hasPrivacy ? ['/privacy/'] : []),
  ];
  const body =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    paths
      .map((p) => {
        const imgs = (images.get(p) ?? []).map((u) => `<image:image><image:loc>${u}</image:loc></image:image>`).join('');
        return `  <url><loc>${new URL(p, site).href}</loc>${imgs}</url>`;
      })
      .join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
