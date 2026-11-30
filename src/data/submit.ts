/**
 * Content for the Submit page (/submit). Edit the text here; the page layout
 * lives in src/pages/submit.astro. Items marked TODO(Karim) need confirming.
 */

/** Who can submit. */
export const WHO = [
  'Undergraduate students',
  "Master's and PhD students",
  'Teachers and researchers',
  'Young professionals',
];

/** Why submit. */
export const WHY = [
  { title: 'Get published', text: 'Your work appears under your name, with your bio, on a public research platform.' },
  { title: 'Build a portfolio', text: 'Signed briefs you can cite in applications, CVs and interviews.' },
  {
    title: 'Reach the right readers',
    text: 'People interested in Egypt, the MENA region and Europe, on the site and through our Instagram carousels.',
  },
];

/** Formats and target lengths. TODO(Karim): confirm formats and word counts. */
export const FORMATS = [
  { name: 'Brief', length: '800–1,500 words', text: 'One question, one clear argument.' },
  { name: 'Analysis', length: '1,500–3,000 words', text: 'A deeper dive, with sources.' },
  {
    name: 'Sector note',
    length: 'Length varies',
    text: 'The economy, tourism and hospitality, fashion, energy and other sectors.',
  },
  { name: 'Op-ed / commentary', length: '600–1,000 words', text: 'A signed argument, written in a measured tone.' },
];

/** Topics we're looking for. */
export const TOPICS = [
  'Egypt',
  'MENA',
  'EU–MENA relations',
  'Economy & markets',
  'Hospitality & tourism',
  'Fashion & culture',
  'Law & institutions',
];

/** Editorial guidelines. TODO(Karim): confirm the rules. */
export const GUIDELINES = [
  'Original and unpublished work.',
  'Claims are sourced, with footnotes or links.',
  'A neutral, analytical tone, with no partisan advocacy.',
  'Plagiarism is rejected, as is AI-generated text that is not disclosed.',
  'A plain-English summary of 2–3 sentences.',
  'A short author bio (2 lines) and, optionally, a photo.',
];

/** How it works. */
export const STEPS = [
  { title: 'Submit via the form', text: 'Send your text and details through the submission form.' },
  { title: 'Editorial review', text: 'An editor reads your piece and checks it against our guidelines.' },
  { title: 'Edits with the author', text: 'We work through edits with you until the piece is ready.' },
  { title: 'Publication', text: 'Your brief goes live on the site and is turned into an Instagram carousel.' },
];

/** Indicative response time. TODO(Karim): set it, e.g. 'within two weeks'. */
export const RESPONSE_TIME = 'TODO(Karim)';

/** What to prepare before opening the form. */
export const CHECKLIST = [
  'Title',
  'A 2–3 sentence summary',
  'Your text, as a Google Doc, Word or PDF link',
  'A short bio (2 lines)',
  'A photo (optional)',
  'Your institution',
  'A contact email',
];

/**
 * FAQ. An answer of null shows a "to be confirmed" placeholder.
 * TODO(Karim): write the answers.
 */
export const FAQ: { q: string; a: string | null }[] = [
  { q: 'Can I submit in French or Arabic?', a: null },
  {
    q: 'Do I keep the rights to my work?',
    // TODO(Karim): confirm. Draft based on the proposed rights policy.
    a: 'Yes. You keep the copyright and grant Ceteris a licence to publish your piece. Readers may then republish it under CC BY-ND 4.0, with credit to you.',
  },
  { q: 'Is it paid?', a: null },
  { q: 'Can I submit something I wrote for a class?', a: null },
  { q: 'Can co-authors submit together?', a: null },
];
