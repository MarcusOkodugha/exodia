#!/bin/sh
# REQUIRED before every version (Marcus, 23 Dec): a deploy without it is refused (tools/passed.cjs, seal.cjs) and the old version stays live.
# What runs and how: tools/check.cjs. Use: sh tools/check.sh, or only some while you work: sh tools/check.sh taps plus
# Then the pictures: 17 screens at phone and computer size against the last commit. Only the screens you meant to change may say DIFF.
# A DIFF Marcus didn't ask for is taken out, or gets his yes in tools/asked.json first (tools/asked.cjs).
set -e
cd "$(dirname "$0")/.."
node tools/css-join.cjs
for f in public/js/*.js public/*.js public/hands-worker.js src/worker.js tools/*.cjs; do node --check "$f"; done
echo "ok   syntax"
node tools/asked.cjs
TOOLS=/tmp/exodia-tools
# A cloud session has Playwright and Chrome installed; elsewhere they are fetched once.
if ! node -e "require('playwright')" 2>/dev/null; then
  [ -d "$TOOLS/node_modules/playwright" ] || { npm i --no-save --silent --prefix "$TOOLS" playwright three@0.170.0; (cd "$TOOLS" && npx playwright install chromium webkit >/dev/null); }
  export NODE_PATH="$TOOLS/node_modules"
fi
[ -d "$TOOLS/node_modules/three" ] || npm i --no-save --silent --prefix "$TOOLS" three@0.170.0
export THREE_DIR="${THREE_DIR:-$TOOLS/node_modules/three}"
node tools/check.cjs "$@"
[ $# -gt 0 ] || node tools/same-screens.cjs HEAD "${SCREENS:-/tmp/same-screens}" | grep -v '^SAME' || true
