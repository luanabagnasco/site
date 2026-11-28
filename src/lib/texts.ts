import { getCollection } from 'astro:content';

/** Testi di Research dal più recente; a parità di anno, per titolo. */
export const sortedTexts = async () =>
  (await getCollection('texts')).sort((a, b) => b.data.year - a.data.year || a.data.title.localeCompare(b.data.title));

/** Tutti i tag usati, in ordine alfabetico. */
export const allTags = (texts: Awaited<ReturnType<typeof sortedTexts>>) =>
  [...new Set(texts.flatMap((t) => t.data.tags))].sort();

/** Indirizzo di un tag (spazi ammessi nei tag: «what do you see»). */
export const tagSlug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
