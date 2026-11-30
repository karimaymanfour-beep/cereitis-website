/** Allowed values for article frontmatter. Labels live in src/i18n/en.ts. */
export const PUBLICATION_TYPES = ['brief', 'analysis', 'sector-note', 'op-ed', 'dataset'] as const;
export const REGIONS = ['egypt', 'mena', 'eu', 'global'] as const;
export const SECTORS = ['politics', 'economy', 'hospitality', 'fashion', 'energy', 'law', 'other'] as const;
export const LANGS = ['en', 'fr', 'ar'] as const;

export type PublicationType = (typeof PUBLICATION_TYPES)[number];
export type Region = (typeof REGIONS)[number];
export type Sector = (typeof SECTORS)[number];
