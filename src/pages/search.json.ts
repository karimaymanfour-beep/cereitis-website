import type { APIRoute } from 'astro';
import { formatDate, topicLabel, ui } from '../i18n';
import { authorsOf, getAuthorMap, getPublications, pubUrl } from '../lib/publications';

/** Index for the header search dialog, built at build time. */
export const GET: APIRoute = async () => {
  const [pubs, authors] = await Promise.all([getPublications(), getAuthorMap()]);
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  const items = pubs.map((p) => {
    const names = authorsOf(p, authors).map((a) => a.data.name);
    return {
      title: p.data.title,
      subtitle: p.data.subtitle,
      url: pubUrl(p),
      label: `${ui.types[p.data.type]} · ${p.data.code}`,
      date: formatDate(p.data.date),
      haystack: norm(
        [p.data.title, p.data.subtitle, p.data.code, ...p.data.topics.map(topicLabel), ...p.data.topics, ...names, ui.sectors[p.data.sector], ...p.data.region.map((r) => ui.regions[r])].join(' '),
      ),
    };
  });
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json' } });
};
