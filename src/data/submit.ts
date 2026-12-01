/**
 * Content for the Submit page (/submit). The text itself lives in
 * src/data/submit.json, editable in the admin at /admin → "Site settings" →
 * "Submit page". Empty values are hidden on the public site.
 */
import data from './submit.json';

/** Who can submit. */
export const WHO: string[] = data.who;
/** Why submit. */
export const WHY: { title: string; text: string }[] = data.why;
/** Formats and target lengths. */
export const FORMATS: { name: string; length: string; text: string }[] = data.formats;
/** Topics we're looking for. */
export const TOPICS: string[] = data.topics;
/** Editorial guidelines. */
export const GUIDELINES: string[] = data.guidelines;
/** How it works. */
export const STEPS: { title: string; text: string }[] = data.steps;
/** Indicative response time, e.g. "within two weeks". Empty = not shown. */
export const RESPONSE_TIME: string = data.responseTime;
/** What to prepare before opening the form. */
export const CHECKLIST: string[] = data.checklist;
/** FAQ. Questions with an empty answer are hidden on the public site. */
export const FAQ: { q: string; a: string }[] = data.faq.map((f) => ({ q: f.question, a: f.answer }));
