#!/bin/sh
set -eu
cd "$(dirname "$0")"

rm -rf dist
mkdir dist
cp -R assets health.txt dist/

# Keep file:// links in the originals and skip Pages' .html redirects online.
for page in *.html; do
  sed -E -e 's|href="index\.html([?#"])|href="/\1|g' \
         -e 's|href="([a-z0-9-]+)\.html([?#"])|href="/\1\2|g' \
         "$page" > "dist/$page"
done
