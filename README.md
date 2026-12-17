# evanemery.design

Static portfolio site with no runtime dependencies. `tools/build.mjs` generates every page from the files in `content/`.

- **Live:** https://evanemery.design. Cloudflare Workers Builds runs `sh tools/deploy.sh` on every push to `main`. That builds with `PROD=1` into `dist/` and publishes in about 1 to 2 minutes.
- **Preview:** https://evanemerydesign.github.io/evanemery-design-preview/. GitHub Pages serves this repo as it stands. It is hidden from search and shows a review bar along the bottom for trying options.

## Run it locally
```
node tools/build.mjs            # rebuild every page (review build)
python3 -m http.server 8971     # then open http://127.0.0.1:8971/
python3 tools/check-widths.py   # with the server running: no page may be wider than the screen
```
To build what the live site gets, run `sh tools/deploy.sh`, which fills `dist/`.

You need Node 20 or newer, and python3 with Pillow and numpy for the image tools. The width check uses Google Chrome.

## Where things are
- `content/projects.json` holds the projects taken from the old site. `content/added.json` holds the newer ones, same shape: `{ "projects": [...], "dims": {...} }`.
- `content/photos.json` and `content/pages.json` hold the edits made in Edit Site, laid over the two files above. Change them through Edit Site, not by hand.
- `content/resume.json` holds the About page lists. The About opening text is `me()` in `tools/build.mjs`.
- `content/short-names.json` gives each title shown on a sticky bar a name of two words or fewer.
- `content/subtitles.json` holds the short phrase beside each title, 3 to 4 words.
- `tools/build.mjs` sets the home page picks (`LEAD`), credits and facts (`FACTS`), the menu, and the review-bar lists. In each list, the first entry is what the live site uses.
- `css/site.css` holds the layout. `css/palettes.css` holds the colours. `css/tokens.css` and `css/bundle.css` are copies from the design system.
- `js/site.js` runs the sticky title springs, the colour-on-scroll photos, the picture hover, the landing slideshow and the menu.
- `assets/img` holds the pictures: `.webp`, each with a `-sm` copy. `assets/video` holds looping clips named after the picture they replace. `assets/shape` holds one icon per project, drawn by `tools/icons.py`. `assets/share` holds the link-preview pictures, made by `tools/share.py`.

## Editing content
Double-click `Edit Site.command`, or run `node tools/editor.mjs`, on the Mac that holds this folder. From there you can change pictures, words, hidden projects, order, the home page and the About page. Publish commits and pushes, which updates the live site.

## Settings in tools/build.mjs
- `EMAIL_LIVE`: set to true once the contact mailbox receives mail.
- `ART_LIVE`: set to true once evanemery.art loads. Until then, Art links go to the art preview site.

## Review bar (preview only)
The review bar lets you try options: Hover, Photos, Titles and Text. Your choice is saved in your browser. A link can also set one, for example `?hover=marks&type=plex`.

## Adding work
1. Add the project to `content/added.json`, with its pictures in `assets/img`. Then add a short name, a phrase in `content/subtitles.json`, and an icon in `tools/icons.py`.
2. Run `node tools/build.mjs` and `python3 tools/check-widths.py`. Check the page at phone width, then push.
