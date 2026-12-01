# Ceteris website

The public website of **Ceteris**, an independent research hub and advisory practice on political and economic risk in Egypt, the MENA region and their relationship with the European Union.

It is a static site built with [Astro](https://astro.build) and Tailwind CSS, hosted on Netlify. Articles, authors and site settings are plain files in this repository; **the admin at `/admin` lets you edit them in your browser** without touching code. No database, no server, no paid services.

- [Publish and edit with the admin (/admin)](#publish-and-edit-with-the-admin-admin)
- [One-time setup: turn on the admin login](#one-time-setup-turn-on-the-admin-login)
- [Still to fill in](#still-to-fill-in)
- [Writing articles](#writing-articles)
- [Working on the code](#working-on-the-code)
- [Change colours, fonts and the logo](#change-colours-fonts-and-the-logo)
- [Markets page (TradingView)](#markets-page-tradingview)
- [Deploy (Netlify) and connect a domain](#deploy)
- [How the project is organised](#how-the-project-is-organised)
- [Quality checks](#quality-checks)

---

## Publish and edit with the admin (/admin)

Go to **`https://<your-site>/admin/`** and click **Login with GitHub**. (Before the first login, do the [one-time setup](#one-time-setup-turn-on-the-admin-login) below.)

| To… | In the admin |
| --- | --- |
| Publish a brief | **Publications → New Publication**, fill in the form, then **Publish → Publish now** |
| Save without publishing | Switch on **Draft**, then publish. Switch it off and publish again when it's ready |
| Edit or delete a brief | **Publications**, click it, change it, then **Publish → Publish now** (deleting is in the same toolbar) |
| Add an author or team member | **Authors → New Author**. Add the author *before* the brief, then pick them in the brief's **Authors** field |
| Change your email, Google Form link, newsletter, Instagram, LinkedIn, the independence statement, the home page blocks | **Site settings → General** |
| Change the Submit page (formats, guidelines, FAQ, response time…) | **Site settings → Submit page** |

Every "Publish" saves a change to GitHub, and **Netlify updates the live site about 1–2 minutes later**. If something is wrong with an article, Netlify keeps the previous version online and shows the reason in its **Deploys** log.

Tips:

- **Images and PDFs**: upload them with the buttons in the form; they are stored with the article and optimised automatically.
- **Footnotes and tables**: switch the article editor from "Rich Text" to **"Markdown"** (toggle at the top right of the editor) and type them as shown in [Writing articles](#writing-articles).
- **Topics**: type them separated by commas (`economy, IMF, tourism`). Each becomes a clickable tag with its own page.
- **Code**: capital letters, number and year with spaces, e.g. `CB 03 2026` (Brief CB, Analysis CA, Sector note CS, Op-ed CO, Dataset CD).

**Who can log in:** anyone with write access to the GitHub repository. To give an editor access, add them in GitHub under the repository's **Settings → Collaborators**.

---

## One-time setup: turn on the admin login

GitHub needs a small "OAuth app" so that the admin can sign you in, and Netlify runs the sign-in for you. This takes about five minutes, once.

1. **Create the GitHub OAuth app.** On GitHub: your profile picture → **Settings → Developer settings → OAuth Apps → New OAuth App**.
   - Application name: `Ceteris admin`
   - Homepage URL: your site's address, e.g. `https://your-site.netlify.app`
   - Authorization callback URL: **`https://api.netlify.com/auth/done`**
   - Click **Register application**. Copy the **Client ID**, then click **Generate a new client secret** and copy the **secret** (it is shown only once).
2. **Give it to Netlify.** In Netlify, open your project → **Project configuration → Security → OAuth** → under **Authentication providers**, click **Install provider** → choose **GitHub** → paste the Client ID and the secret → **Install**.
   ([Netlify's guide](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/), in case the menu names change.)
3. Open `https://your-site.netlify.app/admin/`, click **Login with GitHub** and approve.

If you rename the GitHub repository, update `repo:` at the top of `public/admin/config.yml`.

**Using the admin on your own computer** (no login needed): run `npx decap-server` in one terminal and `npm run dev` in another, then open `http://localhost:4321/admin/`. Changes are written straight to the files on your computer.

---

## Still to fill in

Until a value is set, the public site simply hides it, or shows a neutral line such as "The submission form opens soon". When you run the site locally (`npm run dev`), each missing value appears as a dashed **TODO** box so it is easy to find.

| What | Where | Example |
| --- | --- | --- |
| Contact email | Admin → Site settings → General | `contact@ceteris.org` |
| Submission form link (Google Form) | Admin → Site settings → General | `https://docs.google.com/forms/d/e/1FAIpQLS…/viewform` |
| Newsletter sign-up link (the newsletter block appears once set) | Admin → Site settings → General | `https://ceteris.substack.com/subscribe` |
| Instagram and LinkedIn links | Admin → Site settings → General | `https://www.instagram.com/ceteris` |
| Advisory enquiry form (optional; otherwise the email is used) | Admin → Site settings → General | a second Google Form link |
| Independence statement wording | Admin → Site settings → General | `Ceteris takes no institutional standpoint. Authors write in a personal capacity.` |
| The four home page value blocks | Admin → Site settings → General | `Independent by nature` + one sentence |
| Extra home page counter (e.g. countries covered) | Admin → Site settings → General | `Countries covered: 12` |
| Formats and word counts, guidelines, response time, FAQ answers | Admin → Site settings → Submit page | `within two weeks` |
| Founder bio, photo, LinkedIn | Admin → Authors → Karim Abouelela | square photo, at least 400×400 px |
| Rights and republishing wording | `src/pages/republishing.astro`, `src/pages/submit.astro` (section 9), `src/components/RepublishNote.astro` | current draft text |
| Privacy policy review (ideally with someone who knows the GDPR) | `src/pages/privacy.astro` | |
| Domain name | Netlify → Domain management (see [Deploy](#deploy)) | `ceteris.org` |

The site's address (used for share links, citations, the sitemap and social cards) is **picked up from Netlify automatically**, including your own domain once connected. There is nothing to set.

To list every placeholder in the code: `grep -rn "TODO(Karim)" src`.

---

## Writing articles

The admin is the easiest way. Under the hood, each article is a folder in **`src/content/publications/`**, named after its address:

```
src/content/publications/egypt-imf-review/
  index.md       ← the article: settings at the top, text below
  cover.jpg      ← optional cover image
  brief.pdf      ← optional PDF
```

To write one by hand, copy **`docs/article-template.md`**, which lists every field. In the text, standard Markdown works: headings (`##`), **bold**, *italic*, links, lists, quotes (`>`), and:

- **Footnotes:** `A claim.[^1]` in the text, and `[^1]: The source.` at the end.
- **Tables:**

  ```md
  | Indicator | 2025 | 2026 |
  | --------- | ---: | ---: |
  | Inflation |  x.x |  x.x |
  ```

- **Images with a caption:** put the image on its own line, then a line of italic text directly under it:

  ```md
  ![What the chart shows](chart.png)

  *Figure 1. Caption text. Source: …*
  ```

- **Pull quotes** (only in hand-written `.mdx` files): `<PullQuote>One sentence lifted from the text.</PullQuote>`

The site checks every article when it builds. A code like `brief one`, an unknown type, or an author that doesn't exist stops the build with a message saying what is wrong, and the previous version of the site stays online.

Reading time, the "Cite this brief" citation, share buttons, related briefs, topic pages, author pages, the RSS feed, the sitemap and the search index are all generated automatically.

---

## Working on the code

You need [Node.js](https://nodejs.org) **22.23 or newer** (Astro 7 requires it). Check with `node -v`.

```bash
npm install        # once, to install dependencies
npm run dev        # local site at http://localhost:4321, reloads as you edit
npm run build      # type-check + production build into dist/ (what Netlify runs)
npm run preview    # serve the production build locally
npm run og-image   # regenerate public/og-default.png after a logo or tagline change
```

Settings that are code rather than content (colours, analytics, the republishing licence) are in **`src/config.ts`**.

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

1. Sign up at [netlify.com](https://www.netlify.com) with your GitHub account.
2. **Add new project → Import an existing project → GitHub**, pick this repository, and click **Deploy**.
3. After a minute or two, the site is live at an address like `ceteris-xyz.netlify.app`. You can rename it in the project's configuration ("Change project name").

From then on, **every change saved to GitHub (by the admin or by hand) updates the site automatically**.

**Custom domain:** buy the domain from any registrar, or from Netlify itself. In Netlify, go to **Domain management → Add a domain** and follow the instructions: either point the domain's nameservers to Netlify (simplest), or add the DNS records it shows at your registrar. HTTPS is set up automatically, and the site starts using the new address on its next build. After adding a domain, update the **Homepage URL** of the GitHub OAuth app (see [one-time setup](#one-time-setup-turn-on-the-admin-login)).

**Optional analytics:** for Plausible, set `ANALYTICS.provider = 'plausible'` and `plausibleDomain` in `src/config.ts`. It is cookie-free, and the privacy page updates itself.

---

## How the project is organised

```
public/admin/               ← the admin: index.html + config.yml (what can be edited, and how)
src/
  content/publications/     ← one folder per article (index.md + images + PDF)
  content/authors/          ← one .json file per author (+ photos)
  data/settings.json        ← contact, links, independence statement, home page blocks
  data/submit.json          ← Submit page text (formats, guidelines, FAQ…)
  data/markets.ts           ← TradingView symbols
  content.config.ts         ← the rules every article and author must follow (zod)
  config.ts                 ← colours, analytics, site name; reads settings.json
  i18n/en.ts                ← all UI strings (labels, buttons) in one file
  layouts/BaseLayout.astro  ← <head>, header, footer, fonts, colours
  components/               ← Header, Footer, ArticleCard, Seo, ShareButtons…
  components/markets/       ← one component per TradingView widget
  components/mdx/           ← PullQuote, Figure (for hand-written .mdx articles)
  lib/publications.ts       ← sorting, related briefs, citations, reading time
  pages/                    ← one file per route (index, publications, markets, submit, about, contact…)
  scripts/                  ← small client-side scripts (menu, copy buttons, consent, motion)
  styles/global.css         ← Tailwind setup, buttons, labels, article typography
docs/article-template.md    ← every article field, for writing by hand
public/                     ← logo files, favicons, default social image
scripts/make-og-image.mjs   ← regenerates the default social image
```

**Pages:** `/`, `/publications` (filters by type, region, sector, topic and year, plus text search; "Load more" after 12), `/publications/[slug]`, `/topics`, `/topics/[tag]`, `/authors/[slug]`, `/markets`, `/submit`, `/about`, `/contact`, `/privacy`, `/republishing`, `/admin`, `/rss.xml`, `/sitemap-index.xml`, `/robots.txt` and a 404 page. The search icon in the header (or the `/` key) searches titles, topics and authors. While there are no articles yet, Home and Publications show a short "first briefs will appear here" message instead.

**SEO:** every page has its own title and description, a canonical URL, Open Graph and Twitter cards (the article cover, or `public/og-default.png`), and the sitemap, `robots.txt` and RSS feed. Article pages carry JSON-LD `Article` data, author pages `Person` and the home page `Organization`. The admin is excluded from search engines.

**Translations later:** all interface text is in `src/i18n/en.ts`. To add French or Arabic, copy it to `fr.ts`/`ar.ts`, translate, register it in `src/i18n/index.ts`, and set `SITE.lang` (and `SITE.dir = 'rtl'` for Arabic) in `src/config.ts`. Layouts use logical CSS properties (`ms-`, `ps-`, `start-`), so they mirror correctly in right-to-left. Articles already have a `lang` field: Arabic articles are rendered right-to-left.

**Why Astro, not Next.js:** this is a content site with no logged-in readers or server logic. Astro outputs plain HTML with very little JavaScript, which is why the pages tested score 100 on Lighthouse. Its content collections give the "one file per article" workflow, with validation built in, and the admin edits those same files.

---

## Quality checks

- `npm run build`: passes with no errors, including `astro check` (TypeScript). While there are no articles, it prints harmless warnings ("No files found … publications" and "collection … is empty"), which disappear with the first article.
- **Admin tested end to end** (Decap CMS local mode): created a brief in the editor with an uploaded cover image, an author, a region and free-form topics; the saved file built into a correct article page, with the image optimised, the author linked and topic pages created. Images inserted inside the text, and PDFs referred to by bare file name (as the admin saves them), also build correctly.
- A malformed article (bad `type`, bad `code`, unknown author) stops the build with a clear message.
- The published HTML contains no "TODO" text; placeholders only appear with `npm run dev`.
- **Lighthouse, mobile** (simulated slow 4G, gzip), measured with the earlier sample articles: 100 for performance, accessibility, best practices and SEO on Home, an article, Publications, About and Contact (Home scored 90 in one of five runs).
- Checked at 1280 px and 390 px wide: no horizontal scrolling, menu and search work with the keyboard, the "Skip to content" link works, filters and search return the right results.
- TradingView widgets checked in a real browser: every symbol on the site shows live data (see [Markets](#markets-page-tradingview)).
