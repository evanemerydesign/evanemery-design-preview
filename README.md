# evanemery.design (mockup)

Static rebuild of robotmadeit.com (Design Bits). No dependencies at runtime.

- `python3 -m http.server 8941`, then http://127.0.0.1:8941/
- `node tools/build.mjs` regenerates every page (`PROD=1` drops noindex)
- `tools/build.mjs` holds the home page picks, model/built pairs, credits and facts
- `content/projects.json` is the project data, made by `python3 tools/extract.py _snapshot/img`
- `_snapshot/img` is the raw 1500px image snapshot (not in git), taken 2026-12-16

Images are web snapshots, not originals.
Left out: the apparel shop, and a stock landscape photo on the transit shelter page.
