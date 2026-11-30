/**
 * Ceteris site configuration.
 *
 * Every value Karim still has to supply is marked `TODO(Karim)`. A value that is
 * still exactly 'TODO(Karim)' is treated as "not set yet" by the site (see
 * `isSet()` below): links are hidden or replaced by a clear placeholder instead
 * of pointing nowhere. The README lists all of them in one table.
 */

/** The marker used for every value that still has to be provided. */
export const TODO = 'TODO(Karim)';

/** True once a config value has been filled in (i.e. it is no longer a TODO). */
export function isSet(value: string | null | undefined): value is string {
  return typeof value === 'string' && value.trim() !== '' && !value.startsWith('TODO');
}

export const SITE = {
  name: 'Ceteris',
  /** Short line used in the footer, default meta description and social cards. */
  tagline: 'Risk, research and analysis on Egypt, MENA and Europe',
  description:
    'Ceteris is an independent research hub and advisory practice focused on political and economic risk in Egypt, the wider MENA region and their relationship with the European Union.',
  /**
   * Public URL of the site, without a trailing slash. Used for canonical URLs,
   * the sitemap, RSS and social cards.
   * TODO(Karim): replace with the real domain once it is bought, e.g. 'https://www.ceteris.org'.
   */
  url: 'https://ceteris.example',
  /** Language and text direction of the UI. Arabic later: 'ar' + 'rtl'. */
  lang: 'en',
  dir: 'ltr' as 'ltr' | 'rtl',
  /** Used in the "Cite this brief" block and the article JSON-LD. */
  publisher: 'Ceteris',
};

/**
 * Submission form (Google Forms). Use the full form URL ending in /viewform,
 * not a forms.gle short link: the short link cannot be embedded.
 * Example: 'https://docs.google.com/forms/d/e/1FAIpQLS.../viewform'
 */
export const GOOGLE_FORM_URL = TODO;

/**
 * Newsletter sign-up page (Substack, Mailchimp, Buttondown, a Google Form...).
 * The newsletter block sends the visitor there with their email address
 * appended as ?email=... (Substack and Buttondown prefill it).
 */
export const NEWSLETTER_URL = TODO;

/** Public contact address, shown on the Contact page and in the footer. */
export const CONTACT_EMAIL = TODO;

/**
 * Optional second Google Form for advisory/research enquiries.
 * Leave as TODO to use the contact email instead.
 */
export const ADVISORY_FORM_URL = TODO;

export const SOCIAL = {
  instagram: TODO, // e.g. 'https://www.instagram.com/ceteris'
  linkedin: TODO, // e.g. 'https://www.linkedin.com/company/ceteris'
};

/** Shown in the footer, on About and at the end of every article. */
export const INDEPENDENCE_STATEMENT =
  // TODO(Karim): confirm wording.
  'Ceteris takes no institutional standpoint. Authors write in a personal capacity.';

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
 * - 'vercel': enable Web Analytics in the Vercel dashboard first.
 */
export const ANALYTICS: { provider: 'none' | 'plausible' | 'vercel'; plausibleDomain: string } = {
  provider: 'none',
  plausibleDomain: '',
};

/** Home page: the four value blocks. TODO(Karim): confirm the four. */
export const VALUE_BLOCKS = [
  {
    title: 'Independent by nature',
    text: 'Ceteris takes no institutional standpoint. Every brief is signed, and authors write in a personal capacity.',
  },
  {
    title: 'Students and academics',
    text: 'Briefs are written by students, teachers and researchers. Anyone with a sound argument can submit work.',
  },
  {
    title: 'Egypt, MENA & the EU',
    text: 'We start with Egypt, widen to the MENA region and follow its relationship with the European Union.',
  },
  {
    title: 'Beyond politics',
    text: 'Politics and economics first, with sector notes on tourism and hospitality, fashion, energy and more.',
  },
];

/**
 * Home page "reach" counters. Briefs published and contributors are counted
 * automatically from the content. Add more here; a value of TODO shows "—".
 */
export const REACH_EXTRA: { label: string; value: string }[] = [
  { label: 'Countries covered', value: TODO },
];

/**
 * Optional link from the footer and the Submit page to the rights page.
 * The licence readers may republish under. TODO(Karim): confirm.
 */
export const REPUBLISHING_LICENCE = {
  name: 'CC BY-ND 4.0',
  url: 'https://creativecommons.org/licenses/by-nd/4.0/',
};
