import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { LANGS, PUBLICATION_TYPES, REGIONS, SECTORS } from './lib/taxonomy';

/*
 * The admin editor (/admin) writes empty optional fields as "" and file names
 * without "./". These helpers accept both, so an article saved from the admin
 * always builds, while real mistakes (wrong type, bad code, unknown author)
 * still stop the build with a clear message.
 */
const blankToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);
const asRelativePath = (v: unknown) => {
  if (typeof v !== 'string' || v.trim() === '') return undefined;
  const s = v.trim();
  return s.startsWith('./') || s.startsWith('../') || s.startsWith('/') || s.includes('://') ? s : `./${s}`;
};
const slugifyTag = (tag: string) =>
  tag
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Publications live in src/content/publications, either as a folder with its
 * cover image and PDF (`my-brief/index.md`, `my-brief/cover.jpg`, `my-brief/brief.pdf`)
 * or as a single file (`my-brief.md`). The admin always creates folders.
 * The folder or file name becomes the URL: /publications/my-brief.
 * Files and folders starting with "_" are ignored (handy for templates).
 */
const publications = defineCollection({
  loader: glob({
    pattern: ['**/*.{md,mdx}', '!**/_*', '!**/_*/**'],
    base: './src/content/publications',
    generateId: ({ entry }) => entry.replace(/\/index\.mdx?$/, '').replace(/\.mdx?$/, ''),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string().min(1),
      /** One-sentence summary shown on cards and under the title. */
      subtitle: z.string().min(1),
      /** Publication code, e.g. "CB 01 2026": letters, number, year. */
      code: z
        .string()
        .trim()
        .regex(/^[A-Z]{1,4} \d{1,3} \d{4}$/, 'Use a code like "CB 01 2026" (capital letters, number, year)'),
      type: z.enum(PUBLICATION_TYPES),
      date: z.coerce.date(),
      /** Author file names from src/content/authors. An unknown author fails the build. */
      authors: z.array(reference('authors')).min(1),
      region: z.array(z.enum(REGIONS)).min(1),
      /** Free tags, rendered as pills. Normalised to lowercase-with-hyphens, e.g. "Supply chains" → "supply-chains". */
      topics: z.preprocess(
        blankToUndefined,
        z
          .array(z.string())
          .default([])
          .transform((tags) => [...new Set(tags.map(slugifyTag).filter(Boolean))]),
      ),
      sector: z.enum(SECTORS),
      featured: z.boolean().default(false),
      image: z.preprocess(asRelativePath, image().optional()),
      /** Describes the cover for screen readers. Without it the cover is treated as decorative. */
      imageAlt: z.preprocess(blankToUndefined, z.string().optional()),
      imageCredit: z.preprocess(blankToUndefined, z.string().optional()),
      keyTakeaways: z.preprocess(
        (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string' && s.trim() !== '') : blankToUndefined(v)),
        z.array(z.string()).optional(),
      ),
      /** PDF next to the article, e.g. "brief.pdf" or "./brief.pdf". */
      pdf: z.preprocess(
        asRelativePath,
        z
          .string()
          .regex(/^\.\/[^/]+\.pdf$/i, 'Put the PDF in the article folder and give its file name, e.g. "brief.pdf"')
          .optional(),
      ),
      lang: z.enum(LANGS).default('en'),
      /** Drafts are shown in `npm run dev` but left out of the published site. */
      draft: z.boolean().default(false),
    }),
});

/**
 * Authors and team members: one JSON file per person in src/content/authors.
 * The file name is the author's id, used in articles (e.g. karim-abouelela).
 * A photo goes in the same folder.
 */
const authors = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/authors' }),
  schema: ({ image }) =>
    z.object({
      name: z.string().min(1),
      /** Shown in bylines, e.g. "Student" or "Lecturer in economics". */
      role: z.string().min(1),
      institution: z.preprocess(blankToUndefined, z.string().optional()),
      photo: z.preprocess(asRelativePath, image().optional()),
      bio: z.string().min(1),
      linkedin: z.preprocess(blankToUndefined, z.url().optional()),
      /** Set for people on the Ceteris team, e.g. "Founder" or "Editor". They always appear on About. */
      team: z.preprocess(blankToUndefined, z.string().optional()),
      /** Lower numbers appear first in the team grid. */
      order: z.preprocess(blankToUndefined, z.coerce.number().default(100)),
    }),
});

export const collections = { publications, authors };
