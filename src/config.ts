/**
 * Ceteris site configuration.
 *
 * Values Karim can change without touching code (email, links, the Google Form,
 * the independence statement, home page blocks) live in src/data/settings.json
 * and can be edited in the admin at /admin → "Site settings". An empty value
 * means "not set yet": the public site then hides that link or shows a neutral
 * message, and `npm run dev` shows a dashed TODO box so it is easy to spot.
 *
 * Brand colours and technical settings stay in this file.
 */
import settings from './data/settings.json';

/** True once a setting has been filled in. */
export function isSet(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '' && !value.startsWith('TODO');
}

/** Show "TODO" placeholders only when running the site locally (npm run dev). */
export const SHOW_TODOS = Boolean(import.meta.env?.DEV);

// On Netlify, URL is the site's main address (the custom domain once one is added).
const netlifyUrl = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.URL;

export const SITE = {
  name: 'Ceteris',
  /** Short line used in the footer, default meta description and social cards. */
  tagline: 'Risk, research and analysis on Egypt, MENA and Europe',
  description:
    'Ceteris is an independent research hub and advisory practice focused on political and economic risk in Egypt, the wider MENA region and their relationship with the European Union.',
  /**
   * Public URL of the site, without a trailing slash. Used for canonical URLs,
   * the sitemap, RSS, share links and social cards. Set "siteUrl" in
   * settings.json to force one; otherwise Netlify's address is used.
   */
  url: (settings.siteUrl || netlifyUrl || 'https://ceteris.example').replace(/\/$/, ''),
  /** Language and text direction of the UI. Arabic later: 'ar' + 'rtl'. */
  lang: 'en',
  dir: 'ltr' as 'ltr' | 'rtl',
  /** Used in the "Cite this brief" block and the article JSON-LD. */
  publisher: 'Ceteris',
};

/**
 * Submission form (Google Forms). Use the full form URL ending in /viewform,
 * not a forms.gle short link: the short link cannot be embedded.
 */
export const GOOGLE_FORM_URL = settings.googleFormUrl;

/** Newsletter sign-up page. The block sends visitors there with ?email=... appended. */
export const NEWSLETTER_URL = settings.newsletterUrl;

/** Public contact address, shown on the Contact page and in the footer. */
export const CONTACT_EMAIL = settings.contactEmail;

/** Optional second Google Form for advisory enquiries; otherwise the contact email is used. */
export const ADVISORY_FORM_URL = settings.advisoryFormUrl;

export const SOCIAL = {
  instagram: settings.instagramUrl,
  linkedin: settings.linkedinUrl,
};

/** Shown in the footer, on About and at the end of every article. */
export const INDEPENDENCE_STATEMENT = settings.independenceStatement;

/** Home page: the four value blocks. */
export const VALUE_BLOCKS: { title: string; text: string }[] = settings.valueBlocks;

/**
 * Home page "reach" counters. Briefs published and contributors are counted
 * automatically from the content; these are extra ones. Empty values are hidden.
 */
export const REACH_EXTRA: { label: string; value: string }[] = settings.reachExtra;

/**
 * Brand colours. These are the only place colours are defined: the layout turns
 * them into CSS variables, and Tailwind classes such as `text-accent` or
 * `bg-cream` read those variables. Defaults come from the Seal logo kit.
 */
export const COLORS = {
  /** Body text. */
  ink: '#16181D',
  /** Deep accent: navy from the logo. Buttons, links, the footer, counters. */
  accent: '#13213A',
  /** Lighter accent for hover states. */
  accentSoft: '#2B4470',
  /** Warm secondary accent: ochre from the logo. Decorative marks only (3.2:1 on white). */
  ochre: '#B8873B',
  /** Darker ochre that passes WCAG AA as text on white and cream. */
  ochreInk: '#8A6326',
  /** Page background. */
  paper: '#FFFFFF',
  /** Off-white sections (cream from the logo). */
  cream: '#F4F1EA',
  /** Very light off-white for subtle panels. */
  mist: '#FAF8F4',
  /** Hairline rules and borders. */
  rule: '#E2DDD2',
  /** Stronger rules (logo divider colour). */
  ruleStrong: '#CFC8BA',
  /** Secondary text (logo subline colour). */
  muted: '#5A5446',
};

/**
 * Privacy-friendly analytics, off by default.
 * - 'plausible': set plausibleDomain to your site's domain.
 * - 'vercel': only if the site is hosted on Vercel with Web Analytics enabled.
 */
export const ANALYTICS: { provider: 'none' | 'plausible' | 'vercel'; plausibleDomain: string } = {
  provider: 'none',
  plausibleDomain: '',
};

/** The licence readers may republish Ceteris briefs under. */
export const REPUBLISHING_LICENCE = {
  name: 'CC BY-ND 4.0',
  url: 'https://creativecommons.org/licenses/by-nd/4.0/',
};
