import { SITE } from '../config';
import { en, type UIStrings } from './en';

const dictionaries: Record<string, UIStrings> = { en };

/** UI strings for the site language. Add fr/ar dictionaries to `dictionaries`. */
export const ui: UIStrings = dictionaries[SITE.lang] ?? en;

/** Display label for a free-form topic tag, e.g. "supply-chains" -> "Supply chains". */
export function topicLabel(tag: string): string {
  const known = ui.topicLabels[tag];
  if (known) return known;
  const words = tag.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const dateFormatter = new Intl.DateTimeFormat(SITE.lang, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDate(date: Date): string {
  return dateFormatter.format(date);
}
