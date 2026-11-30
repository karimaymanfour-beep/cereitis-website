import { getCollection, type CollectionEntry } from 'astro:content';
import { SITE } from '../config';
import { formatDate, ui } from '../i18n';

export type Publication = CollectionEntry<'publications'>;
export type Author = CollectionEntry<'authors'>;

/** All publications, newest first. Drafts are included in `npm run dev` only. */
export async function getPublications(): Promise<Publication[]> {
  const all = await getCollection('publications', ({ data }) => import.meta.env.DEV || !data.draft);
  return all.sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf() || b.data.code.localeCompare(a.data.code),
  );
}

/** All authors, keyed by id. */
export async function getAuthorMap(): Promise<Map<string, Author>> {
  const authors = await getCollection('authors');
  return new Map(authors.map((a) => [a.id, a]));
}

/** Resolve a publication's author references. */
export function authorsOf(pub: Publication, map: Map<string, Author>): Author[] {
  return pub.data.authors.map((ref) => {
    const author = map.get(ref.id);
    if (!author) throw new Error(`Unknown author "${ref.id}" in ${pub.id}`);
    return author;
  });
}

/** "Alex Sample and Sam Example" / "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** Byline detail, e.g. "Student, University of Strasbourg". */
export function authorRole(author: Author): string {
  return [author.data.role, author.data.institution].filter(Boolean).join(', ');
}

// Trailing slashes match the built URLs (dist/publications/x/index.html), canonicals and the sitemap.
export const pubUrl = (pub: Publication) => `/publications/${pub.id}/`;
export const topicUrl = (tag: string) => `/topics/${tag}/`;
export const authorUrl = (id: string) => `/authors/${id}/`;

/** Estimated reading time in minutes (about 220 words a minute). */
export function readingTime(body: string | undefined): number {
  const text = (body ?? '')
    .replace(/^import .*$/gm, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`|[\]()-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Up to `n` other publications, ranked by shared topics, sector and region. */
export function relatedTo(pub: Publication, all: Publication[], n = 3): Publication[] {
  const scored = all
    .filter((p) => p.id !== pub.id)
    .map((p) => {
      const topics = p.data.topics.filter((t) => pub.data.topics.includes(t)).length;
      const regions = p.data.region.filter((r) => pub.data.region.includes(r)).length;
      const sector = p.data.sector === pub.data.sector ? 1 : 0;
      return { p, score: topics * 3 + sector * 2 + regions };
    })
    .sort((a, b) => b.score - a.score || b.p.data.date.valueOf() - a.p.data.date.valueOf());
  return scored.slice(0, n).map((s) => s.p);
}

const HONORIFICS = /^(dr|prof|professor|mr|mrs|ms|mx)\.?$/i;

/** "Dr Sam Example" -> "Example, S." */
function citationName(name: string): string {
  const parts = name.split(/\s+/).filter((p) => !HONORIFICS.test(p));
  const surname = parts.pop() ?? name;
  const initials = parts.map((p) => `${p.charAt(0)}.`).join(' ');
  return initials ? `${surname}, ${initials}` : surname;
}

/** Harvard-style citation for the "Cite this brief" block. */
export function citation(pub: Publication, authors: Author[], url: string): string {
  const names = authors.map((a) => citationName(a.data.name));
  const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const year = pub.data.date.getUTCFullYear();
  const type = ui.types[pub.data.type];
  return `${who} (${year}) '${pub.data.title}', ${SITE.publisher} ${type} ${pub.data.code}, ${formatDate(pub.data.date)}. Available at: ${url}`;
}

// PDFs placed next to articles are bundled as assets; this maps each to its built URL.
const pdfFiles = import.meta.glob<string>('/src/content/publications/**/*.pdf', {
  query: '?url',
  import: 'default',
  eager: true,
});

/** URL of the article's attached PDF, or undefined. Fails the build if the file is missing. */
export function pdfUrl(pub: Publication): string | undefined {
  if (!pub.data.pdf) return undefined;
  const dir = (pub.filePath ?? '').replace(/\/[^/]+$/, '');
  const key = `/${dir}/${pub.data.pdf.slice(2)}`;
  const url = pdfFiles[key];
  if (!url) throw new Error(`PDF "${pub.data.pdf}" not found for ${pub.id} (looked for ${key})`);
  return url;
}

/** Sorted unique values helper for filters and counters. */
export function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
