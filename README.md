# evanemery.design (mockup)

Static site. No dependencies at runtime.

Design: follows the Evan Emery Design System (the live Claude artifact, not the older Drive copy). `css/tokens.css` and `css/bundle.css` are copies of its files; refresh them from there. Colour is set in `css/palettes.css`: M1 Red-orange with putty and ledger green (default), A6 Milled aluminium, C2 Rodchenko kiosk, one loud pop in each. The audience is people hiring for robotics, in universities or industry, then designers and clients. Big titles have their own face (Space Mono default, `TITLES`). Text type sets (IBM Plex Sans default, Inter, Geist, Barlow, Space Mono, B612, Jost, Sofia Sans) are in the same file; production loads only the first in `TYPES`. The review bar at the bottom switches both and is left out of the production build; `?palette=a6&type=plex` on a link opens that mix. Fonts load from Google Fonts until one set is chosen. Pop is about one accent per screen, never a whole section. The home page opens on the work itself (`LEAD` and `FORMS` in `tools/build.mjs`). No caution stripes: use drafting marks such as the ruler edge.

- `python3 -m http.server 8941`, then http://127.0.0.1:8941/
- `node tools/build.mjs` regenerates every page (`PROD=1` drops noindex)
- `tools/build.mjs` holds the home page picks, order, colours, credits and facts
- `content/projects.json` is the project data, made by `python3 tools/extract.py _snapshot/img`
- `_snapshot/img` is the raw 1500px image snapshot (not in git), taken 2026-12-16

Images are web snapshots, not originals.
Left out: the apparel shop, and a stock landscape photo on the transit shelter page.

## Screen prints
`python3 tools/halftone.py` (needs Pillow and numpy) cuts halftone dot screens from chosen pictures into `assets/print/`. The page fills the dots with the palette pop colour over white.

## Editing the site
Double-click `Edit Site.command` (or `node tools/editor.mjs`), on the Mac that holds this folder. Pictures, words, hiding projects, order, the home page and the About page are all there. Changes save on this computer; Publish commits and pushes them.
- `content/photos.json`: picture lists, captions, main pictures, link preview choices
- `content/pages.json`: hidden projects, rewritten words, group order, home page picks and words
- `content/resume.json`: the About lists
The build lays the first two over `projects.json` and `added.json`, so change those in the editor, not in the originals. Removed pictures go to `_removed/` on this computer. Needs node, python3 with Pillow, and Xcode command line tools for video.

Link previews: "Main link preview" at the top under Home page sets the card for the whole site; each project follows its main picture unless one is chosen. The standard card is `tools/share-home.jpg`, drawn by `tools/share-home.html`.

## Icons
`python3 tools/icons.py` writes one solid icon per project to `assets/shape/<id>.svg`. The drawing rules are at the top of the file. A new project needs an icon there.

## Adding work
- New projects: `content/added.json`, `{ "projects": [...], "dims": {...} }`, same shape as `content/projects.json`.
- Looping clips: save `assets/video/<image-id>.mp4`; every tile using that image plays the clip instead.

## About
- `content/resume.json` holds the About page: roles, teaching, exhibitions, publications, education, tools. The opening text is `me()` in `tools/build.mjs`.
