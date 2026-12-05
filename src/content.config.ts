import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// I contenuti arrivano dal compilatore (scripts/import.mjs). Qui si validano.

const status = z.enum(['ready', 'published']);
const text = z.string().default('');

const format = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  unit: z.string().default('cm'),
});

const cycles = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/cycles' }),
  schema: z.object({
    title: z.string(),
    tagline: text,
    description: text,
    order: z.number().default(99),
  }),
});

const series = defineCollection({
  loader: glob({
    pattern: '*/series.json',
    base: './src/content/series',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      cycle: z.string().default(''),
      order: z.number().default(999),
      year_start: z.number().int(),
      year_end: z.number().int().nullable().default(null),
      ongoing: z.boolean().default(false),
      location: text,
      technique: text,
      medium: z.string(),
      formats: z.array(format).min(1),
      edition: z.string(),
      works_total: z.number().int().positive(),
      tagline: text,
      description: text,
      count_note: text,
      // Nota sulle immagini di origine (es. «Original images reworked by the artist.»), mostrata nella pagina della serie.
      credit_note: text,
      status,
      // Dati per i social (non mostrati sul sito): letti dall'automatismo di luanabagnasco/social.
      social: z
        .object({ enabled: z.boolean().default(true), text: text, hashtags: text })
        .default({ enabled: true, text: '', hashtags: '' }),
      works: z
        .array(
          z.object({
            key: z.string(),
            title: z.string(),
            year: z.number().int().nullable().default(null),
            image: image(),
            alt: text,
            cover: z.boolean().default(false),
            medium: text,
            technique: text,
            location: text,
            formats: z.array(format).default([]),
            social: z.boolean().default(true),
            // Credito dell'immagine di origine (es. NASA, ESA, STScI), mostrato nella pagina dell'opera.
            credit: text,
            source_url: text,
          }),
        )
        .min(1)
        .max(6),
    }),
});

const projects = defineCollection({
  loader: glob({
    pattern: '*/project.json',
    base: './src/content/projects',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      nav_label: z.string(),
      order: z.number().default(99),
      body: z.string().min(1),
      url: text,
      url_label: text,
      status,
      images: z
        .array(z.object({ image: image(), alt: text, caption: text }))
        .max(4)
        .default([]),
      // Istanze (es. What Do You See?): solo mesi, AAAA-MM; fine facoltativa.
      instances: z
        .array(z.object({
          start: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
          end: z.string().regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/).default(''),
          city: z.string().min(1),
          event: z.string().min(1),
          space: text,
        }))
        .default([]),
    }),
});

const texts = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/texts' }),
  schema: z.object({
    title: z.string(),
    year: z.number().int(),
    tags: z.array(z.string()).default([]),
    epigraph: text,
    epigraph_author: text,
    summary: text,
    link: text,
    status,
  }),
});

const about = defineCollection({
  loader: glob({ pattern: 'about.json', base: './src/content/about' }),
  schema: z.object({
    bio: z.string().min(1),
    email: z.string(),
    instagram: z.string(),
    status,
    exhibitions: z
      .array(z.object({ year: z.number().int(), title: z.string(), type: text, venue: text, city: text }))
      .default([]),
    awards: z
      .array(z.object({ year: z.number().int(), award: z.string(), city: text, result: text, work: text }))
      .default([]),
    publications: z
      .array(z.object({ year: z.number().int(), citation: z.string(), url: text }))
      .default([]),
  }),
});

// Statement: una pagina sola, testo in Markdown (come i testi di Research).
const statement = defineCollection({
  loader: glob({ pattern: 'statement.md', base: './src/content/statement' }),
  schema: z.object({
    epigraph: text,
    epigraph_author: text,
    status,
  }),
});

// Privacy: una pagina sola, linkata solo dal piè di pagina.
const privacy = defineCollection({
  loader: glob({ pattern: 'privacy.md', base: './src/content/privacy' }),
  schema: z.object({
    updated: z.string().min(1),
    status,
  }),
});

const settings = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/settings' }),
  schema: z.object({
    // Posizione del blocco «serie autonome» nella pagina Work, sulla stessa scala dell'order dei cicli.
    standalone_order: z.number().default(1000),
  }),
});

export const collections = { cycles, series, projects, texts, about, statement, privacy, settings };
