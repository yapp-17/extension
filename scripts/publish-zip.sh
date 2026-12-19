#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
landing=../landing-page
zip_path=public/solo-hunter-extension.zip
for repo in . "$landing"; do
  [[ $(git -C "$repo" branch --show-current) == main ]] || { echo "$repo: main required" >&2; exit 1; }
  git -C "$repo" diff --quiet && git -C "$repo" diff --cached --quiet || { echo "$repo: commit pending changes first" >&2; exit 1; }
done
git push origin main
# Build exactly the published commit in a fresh checkout.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
git clone --quiet --local --branch main . "$stage/source"
(cd "$stage/source" && pnpm install --frozen-lockfile)
(cd "$stage/source" && pnpm run build)
mv "$stage/source/.output/chrome-mv3" "$stage/X-MAS"
(cd "$stage" && zip -qr extension.zip X-MAS && unzip -tq extension.zip)
git -C "$landing" pull --ff-only origin main
cp "$stage/extension.zip" "$landing/$zip_path"
git -C "$landing" add "$zip_path"
if ! git -C "$landing" diff --cached --quiet; then
  git -C "$landing" commit -m "build: publish extension $(git rev-parse --short HEAD)"
fi
git -C "$landing" push origin main
