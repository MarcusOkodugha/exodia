#!/bin/sh
# Before every push (GitHub Actions is blocked on the account, so nothing checks after a push):
#   1. syntax of every script, no name defined twice, every lift on the right muscles
#   2. the flows that must never break (logging, Quick add, Import, /admin), in Chrome and Safari's engine
#   3. 17 screens at phone and computer size against the last commit, pixel by pixel
# Use: sh tools/check.sh            (first run installs Playwright and its browsers into /tmp, about a minute)
# A refactor must end with "Every screen is the same."; a visual change may only change the screens it meant to.
set -e
cd "$(dirname "$0")/.."
for f in public/js/*.js public/body3d.js public/hands-worker.js public/sw.js src/worker.js; do node --check "$f"; done
echo "Syntax OK"
node tools/dupes.cjs # one shared scope: a name defined in two files breaks the app on load
node tools/muscle-check.cjs # every lift lands on the right muscles (a word like "decline" or a brand never decides)
node tools/note-check.cjs # bodyweight in a note is read, and the lift beside it is left whole
TOOLS=/tmp/exodia-tools
if [ ! -d "$TOOLS/node_modules/playwright" ]; then
  npm i --no-save --silent --prefix "$TOOLS" playwright@1.49.0 three@0.170.0
  (cd "$TOOLS" && npx playwright install chromium webkit >/dev/null)
fi
export NODE_PATH="$TOOLS/node_modules"
[ -d "$TOOLS/node_modules/three" ] || npm i --no-save --silent --prefix "$TOOLS" three@0.170.0
export THREE_DIR="${THREE_DIR:-$TOOLS/node_modules/three}"
node tools/core-flows.cjs
node tools/clumsy-check.cjs # clumsy taps: a note landing mid-number, the app closing mid-note, double taps on send and mic
sh tools/with-server.sh node tools/plus-check.cjs # + on a set: every fast tap counts, nothing leaves the finger, number pad included
sh tools/with-server.sh node tools/tick-check.cjs # the iPhone tick: one per tap, every button does what it did, nothing moves
node tools/names-check.cjs # one lift or activity is one row whatever it was called
sh tools/with-server.sh node tools/anatomy-check.cjs # the anatomy's hands, tilt, 3D view, instructions, tool places, taps and top bar as Marcus signed them off (v736), on Trends, in the brain and in the dark
sh tools/with-server.sh node tools/graphics-check.cjs # the phone takes the graphics away: never a white brain, never a page without a way out
sh tools/with-server.sh node tools/hand-check.cjs # hand turning glides on every screen frame; a tapped muscle's info stays open through redraws
sh tools/with-server.sh node tools/together-check.cjs # Train together: the Recovery/Workout/Strength/Aura row centred, no name over it, normal and full screen
sh tools/with-server.sh node tools/later-sets-check.cjs # Train together: later sets of a friend are added once, your own stay
sh tools/with-server.sh node tools/turn-check.cjs # phone sideways fills the whole screen, also when iOS gives a stale width at launch
sh tools/with-server.sh node tools/lag-check.cjs # a 3-year log at phone speed: taps stay under their time limits
node tools/same-screens.cjs HEAD "${1:-/tmp/same-screens}"
