---
# TEMPLATE for writing an article by hand (the admin at /admin does this for you).
# Copy this file into src/content/publications/ to start a new article.
#
# Simple article:  src/content/publications/my-brief-title.md
# With images/PDF: src/content/publications/my-brief-title/index.md  (+ cover.jpg, brief.pdf in the same folder)
# The file or folder name becomes the URL: /publications/my-brief-title
title: "Title of the brief"
subtitle: "One-sentence summary shown on cards and under the title."
code: "CB 02 2026"            # Brief CB, Analysis CA, Sector note CS, Op-ed CO, Dataset CD + number + year
type: brief                    # brief | analysis | sector-note | op-ed | dataset
date: 2026-12-01
authors: [karim-abouelela]     # file names from src/content/authors (add new authors there first)
region: [egypt]                # any of: egypt, mena, eu, global
topics: [economy]              # free tags, lowercase-with-hyphens; shown as pills
sector: economy                # politics | economy | hospitality | fashion | energy | law | other
featured: false                # true = shown large at the top of the home page
# image: ./cover.jpg           # optional, 16:9 works best (folder articles only)
# imageAlt: "Describe the image for screen readers"   # required when image is set
# imageCredit: "Photo: Name / Licence"
# keyTakeaways:                # optional box at the top
#   - "First takeaway."
#   - "Second takeaway."
# pdf: ./brief.pdf             # optional download button (folder articles only)
lang: en                       # en | fr | ar
draft: true                    # true = visible in `npm run dev` only, not published
---

Write the article here in Markdown.

## A heading

A paragraph with a footnote.[^1] Links look like [this](https://example.com).

> A quotation from a source.

| Column | Column |
| ------ | -----: |
| Text   |    1.0 |

[^1]: The footnote text.
