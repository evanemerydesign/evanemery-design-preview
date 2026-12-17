#!/bin/sh
# Production build for Cloudflare: search-ready, no review bar, only public files in dist/.
set -e
PROD=1 node tools/build.mjs
rm -rf dist && mkdir dist
cp -R index.html about work assets css js favicon.svg favicon.ico apple-touch-icon.png robots.txt dist/
