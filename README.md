# Ceteris website

The public website of **Ceteris**, an independent research hub and advisory practice on political and economic risk in Egypt, the MENA region and their relationship with the European Union.

It is a static site built with [Astro](https://astro.build) and Tailwind CSS. Articles are Markdown files in a folder: no database, no CMS, no backend, no paid APIs.

- [Quick start](#quick-start)
- [Placeholders to fill in: `TODO(Karim)`](#placeholders-to-fill-in-todokarim)
- [Add an article](#add-an-article)
- [Add an author](#add-an-author)
- [Remove the sample content](#remove-the-sample-content)
- [Change the Google Form, newsletter, email and social links](#change-the-google-form-newsletter-email-and-social-links)
- [Change colours, fonts and the logo](#change-colours-fonts-and-the-logo)
- [Markets page (TradingView)](#markets-page-tradingview)
- [Deploy (Netlify) and connect a domain](#deploy)
- [How the project is organised](#how-the-project-is-organised)
- [Quality checks](#quality-checks)

---

## Quick start

You need [Node.js](https://nodejs.org) **22.23 or newer** (Astro 7 requires it). Check with `node -v`.

```bash
npm install        # once, to install dependencies
npm run dev        # local site at http://localhost:4321, reloads as you edit
npm run build      # type-check + production build into dist/ (fails on bad articles)
npm run preview    # serve the production build locally
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm run check` | Type-check the project (also part of `npm run build`). |
| `npm run remove-samples` | Delete the six SAMPLE articles and the three sample authors. |
| `npm run og-image` | Regenerate `public/og-default.png`, the default social-media card, after a logo or tagline change. |

---

## Placeholders to fill in: `TODO(Karim)`

Everything the site still needs from you is marked `TODO(Karim)` in the code. Until a value is set, the site shows a clear dashed placeholder (or hides the link) instead of a broken link. Most values live in **`src/config.ts`**.

| What | File | Example value |
| --- | --- | --- |
| Domain name (used for canonical URLs, sitemap, RSS, social cards) | `src/config.ts` → `SITE.url` | `'https://www.ceteris.org'` |
| Google Form URL (submissions) | `src/config.ts` → `GOOGLE_FORM_URL` | `'https://docs.google.com/forms/d/e/1FAIpQLS…/viewform'` |
| Newsletter sign-up URL | `src/config.ts` → `NEWSLETTER_URL` | `'https://ceteris.substack.com/subscribe'` |
| Contact email | `src/config.ts` → `CONTACT_EMAIL` | `'contact@ceteris.org'` |
| Instagram URL | `src/config.ts` → `SOCIAL.instagram` | `'https://www.instagram.com/ceteris'` |
| LinkedIn URL | `src/config.ts` → `SOCIAL.linkedin` | `'https://www.linkedin.com/company/ceteris'` |
| Advisory enquiry form (optional; otherwise the contact email is used) | `src/config.ts` → `ADVISORY_FORM_URL` | `'https://docs.google.com/forms/d/e/…/viewform'` |
| Independence statement wording | `src/config.ts` → `INDEPENDENCE_STATEMENT` | `'Ceteris takes no institutional standpoint. Authors write in a personal capacity.'` |
| The four home page value blocks | `src/config.ts` → `VALUE_BLOCKS` | `{ title: 'Independent by nature', text: '…' }` |
| Extra home page counters (e.g. countries covered) | `src/config.ts` → `REACH_EXTRA` | `{ label: 'Countries covered', value: '12' }` |
| Final colours (only if different from the logo kit) | `src/config.ts` → `COLORS` | `accent: '#13213A'` |
| Republishing licence | `src/config.ts` → `REPUBLISHING_LICENCE` | `{ name: 'CC BY-ND 4.0', url: 'https://creativecommons.org/licenses/by-nd/4.0/' }` |
| Founder bio line | `src/data/authors.json` → `karim-abouelela` → `bio`, `role`, `institution` | `"bio": "Karim Abouelela founded Ceteris and…"` |
| Founder photo (optional) | add `src/assets/authors/karim-abouelela.jpg`, then `"photo": "../assets/authors/karim-abouelela.jpg"` in `src/data/authors.json` | square JPG, at least 400×400 px |
| Founder LinkedIn (optional) | `src/data/authors.json` → `linkedin` | `"https://www.linkedin.com/in/…"` |
| Submission formats and word counts | `src/data/submit.ts` → `FORMATS` | `{ name: 'Brief', length: '800–1,500 words', text: '…' }` |
| Editorial guidelines | `src/data/submit.ts` → `GUIDELINES` | `'Original and unpublished work.'` |
| Indicative response time | `src/data/submit.ts` → `RESPONSE_TIME` | `'within two weeks'` |
| FAQ answers (French/Arabic, rights, payment, class work, co-authors) | `src/data/submit.ts` → `FAQ` (`a: null` shows a placeholder) | `{ q: 'Is it paid?', a: 'Not at the moment…' }` |
| Rights & republishing wording | `src/pages/submit.astro` (section 9), `src/pages/republishing.astro`, `src/components/RepublishNote.astro` | see the current draft text |
| Privacy policy review | `src/pages/privacy.astro` | review before launch; remove the TODO box |

The logo is **done**: the Seal logo kit you supplied is in `public/brand/` (SVG) and `src/assets/brand/` (PNG).

To find any placeholder left: `grep -rn "TODO(Karim)" src`.

---

## Add an article

Articles live in **`src/content/publications/`**. Start from **`src/content/publications/_template.md`**, which lists every field. Files and folders whose names start with `_` are ignored.

- **Text only:** create one file, e.g. `src/content/publications/egypt-imf-review.md`.
- **With a cover image or PDF:** create a folder with an `index.md` inside, and put the files next to it:

  ```
  src/content/publications/egypt-imf-review/
    index.md
    cover.jpg
    brief.pdf
  ```

The file or folder name becomes the URL: `/publications/egypt-imf-review`. Use lowercase words joined by hyphens.

### Frontmatter

```yaml
---
title: "Egypt's IMF programme: what the next review means"
subtitle: "One-sentence summary shown on cards"
code: "CB 01 2026"            # Brief CB, Analysis CA, Sector note CS, Op-ed CO, Dataset CD + number + year
type: brief                    # brief | analysis | sector-note | op-ed | dataset
date: 2026-11-30
authors: [karim-abouelela]     # ids from src/data/authors.json
region: [egypt, mena]          # egypt | mena | eu | global
topics: [economy, imf]         # free tags (lowercase-with-hyphens), shown as pills
sector: economy                # politics | economy | hospitality | fashion | energy | law | other
featured: false                # true = large on the home page (the newest featured one wins)
image: ./cover.jpg             # optional; 16:9 works best
imageAlt: "Describe the image"  # required when image is set
imageCredit: "Photo: …"        # optional
keyTakeaways:                  # optional box at the top
  - "…"
pdf: ./brief.pdf               # optional "Download PDF" button
lang: en                       # en | fr | ar
draft: false                   # true = only visible in `npm run dev`
---
```

Every field is checked when the site builds (schema in `src/content.config.ts`). A typo, such as a wrong `type`, a badly formatted `code`, an author id that doesn't exist, an image without `imageAlt` or a missing PDF, **stops the build with a message saying what's wrong**, so a broken article can never go live.

### Writing the body

Standard Markdown works: headings (`##`, `###`), **bold**, *italic*, links, lists, tables and quotes (`>`).

- **Footnotes:** `A claim.[^1]` in the text, and `[^1]: The source.` at the end.
- **Images with captions (`.md`):** put the image on its own line, then a line of italic text right under it. That line becomes the caption:

  ```md
  ![What the chart shows](./chart.png)

  *Figure 1. Caption text. Source: …*
  ```

- **Pull quotes and figures (`.mdx`):** name the file `index.mdx` instead of `index.md` to use these components (no import needed):

  ```mdx
  <PullQuote>One sentence lifted from the text.</PullQuote>

  import chart from './chart.png';
  <Figure src={chart} alt="What the chart shows" caption="Figure 1. … Source: …" />
  ```

The sample article `sample-imf-review/index.mdx` uses all of these.

Reading time, the "Cite this brief" citation, share buttons, related briefs (by shared topics, sector and region), topic pages (`/topics/…`), author pages (`/authors/…`), the RSS feed, the sitemap and the search index are all generated automatically.

---

## Add an author

Authors are listed in **`src/data/authors.json`**. Add an entry before using its `id` in an article:

```json
{
  "id": "firstname-lastname",
  "name": "Firstname Lastname",
  "role": "Master's student in international law",
  "institution": "University of Strasbourg",
  "bio": "Two short lines about the author.",
  "photo": "../assets/authors/firstname-lastname.jpg",
  "linkedin": "https://www.linkedin.com/in/…"
}
```

`photo`, `institution` and `linkedin` are optional; without a photo, initials are shown. Add `"team": "Editor"` (and optionally `"order": 2`) for members of the Ceteris team. They always appear in the Team section of the About page. Other authors appear there automatically under "Contributors" once they have published.

---

## Remove the sample content

The site ships with **six SAMPLE articles** (every title starts with "SAMPLE") and **three fake sample authors** (Alex Sample, Dr Sam Example, Jo Placeholder), so every layout can be checked. When you add real content:

```bash
npm run remove-samples
```

This deletes `src/content/publications/sample-*`, `src/assets/authors/sample-*` and the `sample-*` authors in `authors.json`. The founder entry is kept. The site still builds with zero articles: sections without content are hidden.

Good to know: the home page's **"In case you missed it"** section shows the three articles after the featured one and the six latest, so it only appears once there are **10 or more** articles. With the six samples it is hidden.

---

## Change the Google Form, newsletter, email and social links

All in **`src/config.ts`**:

- `GOOGLE_FORM_URL`: used by every "Submit your work" button and by the form embedded at the bottom of `/submit`. Use the long URL that ends in `/viewform` (in Google Forms: **Send** → link icon, *without* "Shorten URL"). `forms.gle` short links cannot be embedded. The site adds `?embedded=true` itself.
- `NEWSLETTER_URL`: the newsletter block sends visitors there with `?email=…` added (Substack and Buttondown prefill it).
- `CONTACT_EMAIL`, `SOCIAL.instagram`, `SOCIAL.linkedin`, `ADVISORY_FORM_URL`.

---

## Change colours, fonts and the logo

**Colours** are defined once, in `COLORS` in `src/config.ts`. They come from the logo kit: navy `#13213A`, ochre `#B8873B`, cream `#F4F1EA`. The layout turns them into CSS variables, and Tailwind classes use them by name (`bg-accent`, `text-muted`, `border-rule`, `text-ochre-ink`…), so changing a value there updates the whole site.

All text/background pairs pass WCAG AA. The logo's ochre `#B8873B` is only 3.2:1 on white, so it is used for decorative marks only; ochre *text* uses the darker `ochreInk` (5.4:1). Keep that rule if you change colours.

**Fonts** are Source Serif 4 (headlines) and Inter (body and UI), self-hosted through Fontsource, so there are no requests to Google, no cookies and no GDPR issue. To change them, swap the `@fontsource-variable/…` packages and imports in `src/layouts/BaseLayout.astro` and the `--font-serif` / `--font-sans` values in `src/styles/global.css`.

**Logo:** the SVGs are in `public/brand/`. The header uses `ceteris-logo-compact.svg`, the footer `ceteris-logo-reversed.svg`, and the favicon is `public/favicon.svg` (the monogram). After replacing them, run `npm run og-image` to update the social card.

**Motion:** smooth scrolling (Lenis) and subtle scroll animations (GSAP) live in `src/scripts/motion.ts`. Add `data-reveal` to an element to make it fade in on scroll; don't put it on content visible at the top of a page. Everything is switched off for visitors whose system asks for reduced motion.

---

## Markets page (TradingView)

`/markets` uses TradingView's free embeddable widgets (no API key). Each widget is its own component in `src/components/markets/`, all built on `TradingViewWidget.astro`, so any of them can be swapped for another provider later without touching the page.

- **Symbols** are all in **`src/data/markets.ts`**: the ticker tape, one list per region, commodities and currencies, cross-rate currencies and calendar countries.
- **Layout:** one section per region (Middle East & Africa first, then Europe, Americas and Asia-Pacific), each with a heading, a one-line context, a link to Ceteris articles for that region, and a market-overview widget. For a single widget with region *tabs* instead, use `<MarketOverview tabs={REGION_TABS} label="World indices" />`.
- **Speed:** widgets load only when scrolled near (lazy) and use the light theme.
- **Cookies:** TradingView may set cookies, so widgets load **only after the visitor clicks "Accept"** in the cookie banner. The banner only appears on pages with a widget (Home ticker, Markets). "Deny" shows a placeholder with a button to load the data. "Cookie settings" in the footer lets visitors change their choice. Ceteris itself sets no cookies.

### Symbol check (done 30 November 2026)

Every symbol was loaded in TradingView's free widgets in a real browser, and every symbol now on the site shows live data. Where a symbol didn't render, alternative exchange prefixes were tried first, as the brief asked:

| Brief asked for | Result | What the site uses |
| --- | --- | --- |
| EGX 30 (Egypt) | ✅ works | `EGX:EGX30`, plus EGX 70 EWI and EGX 100 EWI |
| TASI / Tadawul (Saudi Arabia) — the same index | ❌ not available (`TADAWUL:TASI`, `TVC:TASI`, `INDEX:TASI`) | iShares MSCI Saudi Arabia ETF `AMEX:KSA`, labelled "MSCI ETF, USD" |
| ADX (Abu Dhabi), DFM (Dubai) | ❌ not available (`ADX:FADGI`, `ADX:ADI`, `DFM:DFMGI`, `TVC:` versions) | iShares MSCI UAE ETF `NASDAQ:UAE` |
| QE Index (Qatar) | ❌ not available (`QSE:GNRI`, `TVC:GNRI`) | iShares MSCI Qatar ETF `NASDAQ:QAT` |
| Borsa Istanbul (BIST 100) | ❌ not available (`BIST:XU100`, `TVC:XU100`) | iShares MSCI Turkey ETF `NASDAQ:TUR` |
| JSE (South Africa) | ❌ not available (`JSE:J203`, `JSE:J200`, broker CFDs) | iShares MSCI South Africa ETF `AMEX:EZA` |
| (added) Kuwait, Morocco | ✅ | iShares MSCI Kuwait ETF `AMEX:KWT`, MASI `CSEMA:MASI` |
| Euro Stoxx 50, Nikkei 225, Hang Seng, FTSE MIB, Mexico IPC | `TVC:` versions empty | `STOXX:SX5E`, `INDEX:NKY`, `HSI:HSI`, `INDEX:FTSEMIB`, `INDEX:ME` |
| FTSE 100, ASX 200 | index feeds empty | broker price feeds that track the index (CFDs): `FOREXCOM:UKXGBP`, `FOREXCOM:AUS200` |
| Nifty 50 (India) | ❌ not available | BSE Sensex `BSE:SENSEX` |
| KOSPI (Korea) | ❌ not available anywhere tested | **dropped** |
| Natural gas, wheat, corn | futures (`NYMEX:NG1!`, `CBOT:ZW1!`, `CBOT:ZC1!`) empty | OANDA price feeds: `OANDA:NATGASUSD`, `OANDA:WHEATUSD`, `OANDA:CORNUSD` |

The Middle East & Africa section explains on the page that the ETFs stand in for exchange indices and are priced in US dollars. The S&P 500, Nasdaq 100 and Dow also use broker price feeds (`FOREXCOM:`), as TradingView's own examples do.

TradingView can change which symbols its free widgets carry. If a row ever shows no price, look the symbol up on tradingview.com, try another prefix in `src/data/markets.ts`, or delete the line.

---

## Deploy

The site is fully static (`npm run build` → `dist/`), so any static host works.

**Use Netlify.** Its free plan allows commercial use. Vercel's free "Hobby" plan is limited to personal, non-commercial use, and Ceteris has a paid advisory arm, so on Vercel you would need the Pro plan.

### Netlify (recommended)

`netlify.toml` already holds the settings (build command, output folder, Node version, caching), so there is nothing to configure.

1. Put this folder in a GitHub repository.
2. Sign up at [netlify.com](https://www.netlify.com) with your GitHub account.
3. **Add new site → Import an existing project → GitHub**, pick the repository, and click **Deploy**.
4. After about a minute, the site is live at an address like `ceteris-xyz.netlify.app`. You can rename it under **Site configuration → Change site name**.

From then on, **every change pushed to GitHub redeploys the site automatically**, including a new article added through GitHub's web editor.

**Custom domain** (`TODO(Karim)`): buy the domain from any registrar, or from Netlify itself. In Netlify, go to **Domain management → Add a domain** and follow the instructions: either point the domain's nameservers to Netlify (simplest), or add the DNS records it shows at your registrar. HTTPS is set up automatically. Then set `SITE.url` in `src/config.ts` to the final address (e.g. `https://www.ceteris.org`) and push.

**Optional analytics:** for Plausible, set `ANALYTICS.provider = 'plausible'` and `plausibleDomain` in `src/config.ts`. It is cookie-free, and the privacy page updates itself.

### Vercel (alternative, Pro plan)

**Add New → Project**, import the repository, and keep the defaults (Vercel detects Astro). Set the Node.js version to 22.x under **Settings → General** if it isn't already. Custom domain: **Settings → Domains → Add**. For Vercel Web Analytics, set `ANALYTICS.provider = 'vercel'`.

---

## How the project is organised

```
src/
  config.ts                 ← site settings and all TODO(Karim) values
  content.config.ts         ← article and author schemas (zod)
  content/publications/     ← one .md/.mdx file or folder per article (+ _template.md)
  data/authors.json         ← authors and team
  data/submit.ts            ← Submit page content (formats, guidelines, FAQ…)
  data/markets.ts           ← TradingView symbols
  i18n/en.ts                ← all UI strings (labels, buttons) in one file
  layouts/BaseLayout.astro  ← <head>, header, footer, fonts, colours
  components/               ← Header, Footer, ArticleCard, Seo, ShareButtons…
  components/markets/       ← one component per TradingView widget
  components/mdx/           ← PullQuote, Figure (for .mdx articles)
  lib/publications.ts       ← sorting, related briefs, citations, reading time
  pages/                    ← one file per route (index, publications, markets, submit, about, contact…)
  scripts/                  ← small client-side scripts (menu, copy buttons, consent, motion)
  styles/global.css         ← Tailwind setup, buttons, labels, article typography
public/                     ← logo files, favicons, default social image
scripts/                    ← remove-samples and og-image helpers
```

**Pages:** `/`, `/publications` (filters by type, region, sector, topic and year, plus text search; "Load more" after 12), `/publications/[slug]`, `/topics`, `/topics/[tag]`, `/authors/[slug]`, `/markets`, `/submit`, `/about`, `/contact`, `/privacy`, `/republishing`, `/rss.xml`, `/sitemap-index.xml`, `/robots.txt` and a 404 page. The search icon in the header (or the `/` key) searches titles, topics and authors.

**SEO:** every page has its own title and description, a canonical URL, Open Graph and Twitter cards (the article cover, or `public/og-default.png`), and the sitemap, `robots.txt` and RSS feed. Article pages carry JSON-LD `Article` data, author pages `Person` and the home page `Organization`.

**Translations later:** all interface text is in `src/i18n/en.ts`. To add French or Arabic, copy it to `fr.ts`/`ar.ts`, translate, register it in `src/i18n/index.ts`, and set `SITE.lang` (and `SITE.dir = 'rtl'` for Arabic) in `src/config.ts`. Layouts use logical CSS properties (`ms-`, `ps-`, `start-`), so they mirror correctly in right-to-left. Articles already have a `lang` field: Arabic articles are rendered right-to-left.

**Why Astro, not Next.js:** this is a content site with no logged-in users or server logic. Astro outputs plain HTML with very little JavaScript, which is why the pages tested score 100 on Lighthouse. Its content collections give the "drop a Markdown file in a folder" workflow, with schema validation built in.

---

## Quality checks

Run on the finished build (with the six sample articles):

- `npm run build`: passes with no errors or warnings, including `astro check` (TypeScript).
- A malformed article (bad `type`, bad `code`, unknown author) stops the build with a clear message.
- The site builds with zero articles (after `npm run remove-samples`).
- **Lighthouse, mobile** (simulated slow 4G, served with gzip like a real host). Scores vary a little between runs: Home scored 100 in four of five final runs and 90 in one (all meet the ≥ 90 target).

  | Page | Performance | Accessibility | Best practices | SEO |
  | --- | --- | --- | --- | --- |
  | Home | 100 | 100 | 100 | 100 |
  | Article (`/publications/sample-imf-review/`) | 100 | 100 | 100 | 100 |
  | Publications | 100 | 100 | 100 | 100 |
  | About | 100 | 100 | 100 | 100 |
  | Contact | 100 | 100 | 100 | 100 |

- Checked at 1280 px and 390 px wide: no horizontal scrolling, menu and search work with the keyboard, the "Skip to content" link works, filters and search return the right results.

- TradingView widgets checked in a real browser: every symbol on the site shows live data (see [Markets](#markets-page-tradingview)).
