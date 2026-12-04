import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { allTags, sortedTexts, tagSlug } from '../lib/texts';

// Sitemap generata in build, senza dipendenze.
export const GET: APIRoute = async ({ site }) => {
  const series = await getCollection('series');
  const projects = await getCollection('projects');
  const texts = await sortedTexts();
  const hasStatement = (await getCollection('statement')).length > 0;
  const hasPrivacy = (await getCollection('privacy')).length > 0;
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
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
