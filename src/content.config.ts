import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { LANGS, PUBLICATION_TYPES, REGIONS, SECTORS } from './lib/taxonomy';

/**
 * Publications live in src/content/publications, either as a single file
 * (`my-brief.md`) or as a folder with its cover image and PDF
 * (`my-brief/index.md`, `my-brief/cover.jpg`, `my-brief/brief.pdf`).
 * The file or folder name becomes the URL: /publications/my-brief.
 * Files and folders starting with "_" are ignored (handy for templates).
 */
const publications = defineCollection({
  loader: glob({
    pattern: ['**/*.{md,mdx}', '!**/_*', '!**/_*/**'],
    base: './src/content/publications',
    generateId: ({ entry }) => entry.replace(/\/index\.mdx?$/, '').replace(/\.mdx?$/, ''),
  }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        /** One-sentence summary shown on cards and under the title. */
        subtitle: z.string().min(1),
        /** Publication code, e.g. "CB 01 2026": letters, number, year. */
        code: z
          .string()
          .regex(/^[A-Z]{1,4} \d{1,3} \d{4}$/, 'Use a code like "CB 01 2026" (letters, number, year)'),
        type: z.enum(PUBLICATION_TYPES),
        date: z.coerce.date(),
        /** Author ids from src/data/authors.json. An unknown id fails the build. */
        authors: z.array(reference('authors')).min(1),
        region: z.array(z.enum(REGIONS)).min(1),
        /** Free tags, rendered as pills. Lowercase with hyphens, e.g. "supply-chains". */
        topics: z
          .array(z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Topics are lowercase words joined by hyphens'))
          .default([]),
        sector: z.enum(SECTORS),
        featured: z.boolean().default(false),
        image: image().optional(),
        imageAlt: z.string().optional(),
        imageCredit: z.string().optional(),
        keyTakeaways: z.array(z.string()).optional(),
        /** Path to a PDF next to the article, e.g. "./brief.pdf". */
        pdf: z
          .string()
          .regex(/^\.\/[^/]+\.pdf$/i, 'Put the PDF next to the article and write it as "./file.pdf"')
          .optional(),
        lang: z.enum(LANGS).default('en'),
        /** Drafts are shown in `npm run dev` but left out of the production build. */
        draft: z.boolean().default(false),
      })
      .refine((data) => !data.image || (data.imageAlt && data.imageAlt.trim().length > 0), {
        message: 'imageAlt is required when an image is set',
        path: ['imageAlt'],
      }),
});

/** Authors and team members: src/data/authors.json. */
const authors = defineCollection({
  loader: file('src/data/authors.json'),
  schema: ({ image }) =>
    z.object({
      id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Author ids are lowercase words joined by hyphens'),
      name: z.string().min(1),
      /** Shown in bylines, e.g. "Student" or "Lecturer in economics". */
      role: z.string().min(1),
      institution: z.string().optional(),
      photo: image().optional(),
      bio: z.string().min(1),
      linkedin: z.url().optional(),
      /** Set for people on the Ceteris team, e.g. "Founder" or "Editor". They always appear on About. */
      team: z.string().optional(),
      /** Lower numbers appear first in the team grid. */
      order: z.number().default(100),
    }),
});

export const collections = { publications, authors };
