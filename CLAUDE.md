# Notes for Claude

The website itself is documented in `README.md`.

## Ceteris videos (`video/`)

- `video/STYLE-GUIDE.md` is the house style and the editorial rules for every Ceteris video.
  Read it before planning or writing any video, and run its "Before you deliver" checklist at
  the end.
- `video/template/` is the starting point: a HyperFrames project at 9:16 with five beats, the
  brand fonts and logo, and `frame.md`, which gives the exact values (colours, type, spacing,
  motion). For a new video, copy it to `video/<yyyy-mm-dd>-<slug>/`. Don't edit the template
  for a single video.
- Load the `hyperframes` skill before touching a composition. Run the CLI from inside the
  video's folder with
  `node <repo>/.claude/skills/hyperframes/scripts/plugin-cli.mjs --cli-version 0.10.2 <command>`.
- Facts are fixed: never change a number, date, name or quote from the brief, and never
  invent one. Credit every photo and clip.
- `npm run check` warns about `outside_safe_zone`, `contrast_aa_failure` on highlighted words
  and `film_silent`. These are expected; `video/README.md` explains why. Fix everything else.
