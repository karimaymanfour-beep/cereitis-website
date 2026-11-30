import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE } from '../config';
import { topicLabel, ui } from '../i18n';
import { authorsOf, getAuthorMap, getPublications, joinNames, pubUrl } from '../lib/publications';

export async function GET(context: APIContext) {
  const [pubs, authors] = await Promise.all([getPublications(), getAuthorMap()]);
  return rss({
    title: `${SITE.name} publications`,
    description: SITE.tagline,
    site: context.site ?? SITE.url,
    items: pubs
      .filter((p) => !p.data.draft)
      .map((p) => ({
        title: p.data.title,
        description: p.data.subtitle,
        pubDate: p.data.date,
        link: pubUrl(p),
        author: joinNames(authorsOf(p, authors).map((a) => a.data.name)),
        categories: [ui.types[p.data.type], ...p.data.topics.map(topicLabel)],
      })),
    customData: `<language>${SITE.lang}</language>`,
  });
}
