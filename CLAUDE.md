# Exodia

A phone-first training log among friends: talk, type or paste a workout, it becomes structured data, the app tracks it. Live at https://exodia.marcusokodugha.workers.dev (invite link `/join`).

This repo is **public**. Never commit keys, tokens, profile keys, `/me/<key>` links, admin links or anyone's training. Secrets live only in Cloudflare. Secrets, other Claude accounts, the builder, done cards, beta launches: `docs/OPERATIONS.md` (read it only when the task needs it).

## What matters most

**Rule 1: nothing moves unless you move it.** Buttons, rows and text never shift on their own: not while loading, syncing, redrawing or updating, and never right before or after a tap. A tap does only what it says. A reload (an update, the version button) brings back the same page, scroll, open menu and lists in the first frame, so you can't tell it happened. Reserve space from the first frame; anything that arrives late goes in an overlay or badge. Check this in every change that touches layout, redraws or reloads (Marcus, asked many times; top priority since 29 Nov).

Logging must be fast and never fail: a note should land in a second or two, and anything typed should either log or go somewhere useful. That beats new extras (labs, Aura, looks). When a change trades logging speed or reliability for polish, say so.

## How it's built

- `public/js/`: vanilla JS, no framework, no build step, files by feature that load in the order of `index.html` and share one scope (no imports). Open only the file you need; each starts with a one-line summary. Find things with `grep -n "name" public/js/*.js`.
  - `01-core` start-up, storage, sync, dates, exercise library, icons · `02-history` sets, holds, the phone parser, PRs, Exodia logic · `03-days` a day on Home · `04-exodia-card` Exodia card, Trends charts · `05-recovery` · `06-body` muscles' strength view, 3D body, Trends and Log pages · `07-admin` · `08-settings` incl. body form · `09-strength` standards tables, strength web · `10-ask` questions answered on the phone, search · `11-dock` the box, Quick add, chat panel · `12-shell` example data, banners, quiet updates, onboarding, mic · `13-friends` friends, Train together, notifications · `14-render` render(), one-time tips · `15-logging` changing the log, undo · `16-import` files, gym visits · `17-send` sending notes to the AI · `17a-plans`, `17b-notes`, `17c-notemap` notes in the box (beta `notes`) · `17d-notesync` your notes on all your devices; a locked note is never sent, and no other code may read the `notes` table · `17e-made` the dotted line under what Exodia filled in or changed on a note, and changing it with a tap: use `madeWords()` and `madePanel()` everywhere, never "Claude" or "guess" in the app · `17f-read` a note that just landed is read by the AI at Cloudflare afterwards, in a queue: saving never waits, typed words are only offered a fix, never a locked note · `18-actions` every tap (data-action) · `19-inputs` typing, drop/paste, start-up · `20-gestures` swipes and drags · `20a-tick` the tick on iPhone (beta `ticks`): only a finger's own tap on a button can tick there · `21-brain` the brain in the 3D body: notes, their list, the box inside it (beta `brain`) · `22-brain-home` its card on Home and the Dev menu · `23-earth` the Earth with the real sun: hours of daylight on any day (beta `earth`; `public/earth3d.js` draws it, `public/earth.css`) · `24-calendar` one calendar: notes and to-dos on the training squares, the day under them with its folds · `25-travels.js` flights and places read out of notes, the small Earth beside them, the location switch (`public/places.txt`: the world's towns and airports, public domain, fetched when first needed) · `28-week.js` the ground of the Earth: streets laid on the same globe, your points and week, the distances a pinch stops at (one camera, `earth.cam` in `23-earth.js`: never a second map; `public/streets.js` draws OpenStreetMap squares in a worker; `/api/street` fetches them) · `26-doors` the way between log, brain and Earth: two icons in the box's row, the same spot on the Earth · `27-rooms` feeling at home in the brain (beta `brain`): a note that lands lights its part on Home, the most used notes get a name, and how a raised finger goes through parts and notes · `29-inside` the view from inside the brain: compass, walking, names (`public/inside3d.js` draws it from `brain3d.js`'s own dots; the brain's front is north and one turn of the phone is two of the brain, a whole number so a note keeps its direction).
  - Top-level code may only use what earlier files define; inside functions anything goes. A new file goes in `index.html` and the `SHELL` list in `public/sw.js`, in order.
- `public/theme.css`: every colour by plain name (`--levelElite`, `--recoveryRecovered`, `--clay`, `--bodyPlain`…). JS and the 3D body read the same names (`themeColour()`). Never write a hex in JS or `styles.css`; add a name here.
- `public/styles.css` every style (later rules win: search every rule on a selector before changing it), `public/index.html` the shell, `public/sw.js` the service worker (opens from cache, new versions load only while the app is out of sight), `public/body3d.js` the 3D body, `public/brain3d.js` the brain inside it: a cloud of light points (its dots: `models/brain-dust.bin`, made by `tools/brain-dots.cjs`; still pictures of it for the first frame: `head-light.webp`, `head-dark.webp`), `public/smoke.js` the live smoke on the way in, in a worker, `public/film.js` keeps the short film of the brain card that this phone plays at the next opening, in a worker, `public/brain.css` their styles (`html.brainOn` in front of anything that could touch the rest).
- Updates (`public/sw.js`): a version is one whole set of files. Every deploy writes `public/files.json` by itself (`tools/seal.cjs`, the `build` in `wrangler.jsonc`; not in git), so phones download only what changed, and an open page keeps its own version's files. After any change to `sw.js`, `seal.cjs` or how a page takes a new version: `node tools/update-check.cjs`. The way back from a bad version: revert it and ship that as a new number.
- `src/worker.js`: the Cloudflare Worker. `/api/sync` (devices, per-day timestamps), `/api/parse` + `/api/add` (notes and imports: Claude if a key is set, else Gemini; typed notes race the strong model against Flash-Lite after 2.5 s), `/api/note-read` + `/api/note-change` (one note at a time, only Cloudflare Workers AI, never Google's free Gemini, whose terms rule out personal notes and train on them), `/api/transcribe` (Whisper), `/api/search`, `/api/feedback`, `/api/admin` (admin only), `/join` (a fresh Exodia), `/me/<key>` (private links).
- Simple notes never reach the AI: `parseLocally` in `02-history` reads "bench 100x5", "squat 140 5", "plank 1 min", "dips bw 12", "bench 110 squat 150 deadlift 210" on the phone instantly. Extend it when people's notes show a common shape it misses (the `commands` table has what people sent and how long the AI took).
- `migrations/`: the D1 schema. A new migration must be applied once with `npx wrangler d1 migrations apply exodia --remote`; say so in the reply.
- D1 is readable with `npx wrangler d1 execute exodia --remote --command "SELECT …"`. Read only, unless Marcus asks for a data fix. Never copy people's names, keys or training into the repo or the scratchpad's project copies.

## Design decisions (keep unless Marcus changes them)

- Strength levels: five colours everywhere (lists, strength web, keys, 3D body) from `theme.css` `--levelBeginner` … `--levelElite`: grey, sage, soft purple, clay, Exodia blue. Numbers only: the share of Strength Level lifters each level beats; no "years trained" or "keen lifter".
- Recovery: four steps, full clay (just trained), light clay, light sage, sage (recovered); grey only for never trained. Heavy days (85%+ of best) take the full recovery time. A helping tool, never a rule: no "avoid", "can't train"; say what's fresh and what's recovering, neutrally.
- Switching views (Strength/Recovery, any toggle) never moves the page: both sides keep the same height. Nothing moves while loading either.
- Strength web: straight lines, legs at the top, push right, pull left, rings 2–5 in level colours, no Beginner ring. Standards are per-bodyweight tables in `STANDARDS` (strengthlevel.com is blocked from cloud sessions).
- Exodia is a rolling 10 days: blue only while all five pieces (2 heavy presses, a heavy deadlift, legs, arms, 2 moves) sit in the last 10 days. Legs and arms need 2 working sets with a top set at least half your best. A new hit needs all five done after the last hit. The hit animation plays once per hit per device.
- A name is an account: typing someone's name opens their log (`/api/name`); no PIN, a training app among friends. The admin profile is never handed out by name.
- Options in a switch or row: same size, same line, same weight; labels go outside the switch.
- No emojis in the app. No divider lines inside one thing (a card, a group); space separates parts (asked 4+ times).
- Newest first everywhere.
- Notifications only for something a friend did that matters to you; never confirmations, reminders or the same one twice in 10 minutes.
- Phone app: every pixel counts. Controls sit in rows that already exist (a corner arrow, not a pill with its own band). If something wastes space, even when it follows Marcus's spec, say so.
- Holds (plank, L-sit…) are logged in seconds; bodyweight work shows BW, "+10" when weighted.
- Exercise names in one list are always one size and weight; never a mix of big and small names (Marcus, 30 Nov: "That is banned. Never do that"). Rows that belong together get the same lines between them as a day's sets.
- Warm-ups are sparing: only the big lifts, only sets under 80% of your e1RM at the start (markWarmups); W in the @ box marks one by hand.

## Working on a change

1. Read `public/TODO.md` (open items only) and `git log --oneline -10 origin/main` (other sessions push there). When Marcus asks whether something is done, also check `public/changes.json` and the `commands` table before answering; never build a thing twice.
2. Make the change in the file that owns it. Keep the style: plain functions, template strings, no new dependencies.
3. Bump `exodia-vNNN` and `BUILT` (Stockholm time from `TZ=Europe/Stockholm date +%Y-%m-%dT%H:%M`, never guessed: it shows in Marcus's version stamp) in `public/sw.js` for any change in `public/`, and add `"NNN": ["plain bullet"]` to `public/changes.json` (everyone can read it: no names, keys or admin details).
4. Check, cheapest first, and stop adding checks once the change is proven:
   - Always: `sh tools/check.sh`. Syntax, the core flows in Chrome and Safari's engine, and 17 screens at phone and computer size against the last commit, pixel by pixel. Only the screens you meant to change may say DIFF; look at those pictures (old/new are written for you).
   - Never break what is signed off (Marcus, 22 Dec: hands, tilt, their instructions and icon places were lost while the brain was built): `tools/anatomy-check.cjs` (part of check.sh, about 3 minutes) holds every anatomy control to v736. Never change `anatomy-signed-off.json` to make it pass; only when Marcus asks for that control to change. The camera and motion are made up in it: say that only a phone proves those.
   - When you changed a layout or something only a picture shows: one screenshot at 393 wide of exactly that, plus 1440 if it shows on the computer. Test data goes in `localStorage['exodia.v1']` before load; mock `/api/**`.
   - Only for big layout work (a new page, a redesign): the full sweep `node tools/screens.cjs <out>` (and `ADMIN=0` for what friends see), reading the contact sheets, not every image.
   - Lag: `sh tools/with-server.sh node tools/lag-check.cjs` (3-year log at phone speed). Never raise a limit to make it pass; make the tap faster.
   - Then write the Health card's record: `CORE=<core flows passed> LAG="$(lag-check output)" node tools/health.cjs` (after the version bump).
5. Commit to `main` as Marcus, short and plain like `git log`, no AI attribution: `git -c user.name="Marcus Okodugha" -c user.email="marcus.okodugha247@gmail.com" commit -m "…"`. Commit before `git pull --rebase origin main`; never stash. Push.
6. Deploy: a push to `main` deploys by itself (Cloudflare Workers Builds, working again since 29 Nov; about 30 s). Then fetch `https://exodia.marcusokodugha.workers.dev/sw.js` and confirm the new `CACHE` version. Only if it hasn't changed after 2 minutes: `npx wrangler deploy`, or tell Marcus "pushed, not live yet" with that one command.
7. Update `public/TODO.md`: move the item to Done with its version.

## Money

Everything runs on free tiers (Cloudflare Workers Free, Gemini free tier). Never create R2 buckets, enable paid Cloudflare products, add a payment method or upgrade a plan. If a change needs a paid feature, say so and stop.

## Working with Marcus

- Sweden (Stockholm): kg, Swedish dates, places and federations. He writes fast from his phone, often at the gym: read through typos, ask only when it's genuinely unclear.
- Reply: status first in a word or two ("Shipped (v474)." / "Not shipped."), then one short line per point, then optional detail in a quote starting "> More:". Half the words, all the facts; name things exactly ("Gemini 3.5 Flash-Lite read it"). No `<details>` tags. Clickable markdown links only.
- Every request goes in the Plan panel; tick it with its version when live, prefix his own to-dos with "You:".
- Do the whole thing end to end yourself. Only bring him what he truly must do: logins, dashboards, tokens as numbered taps with exact button names; commands with where to run them ("Terminal on your Mac", starting `cd ~/code/exodia &&`), one per code block, and what he should see when it worked. Never ask for tokens or passwords in chat, never use clipboard tricks (`pbpaste`), use commands that prompt (`npx wrangler secret put NAME`). Write his file names exactly; unknown ones as PASTE-FILE-NAME-HERE.
- Looks: calm and subtle, clay accent, small precise changes over redesigns. A visual ask is a design problem: pick the best-looking answer (size, weight, contrast, spacing), check optical balance in the screenshot. Build what he asks, and when he asks for your suggestion, build it and show it. Anything else that would change how the app looks: a before/after picture first, as a decision.
- Exodia has ONE artifact, "Exodia Status": https://claude.ai/artifact/8H98fivfYpVgPNu2pfxnjD. Never make another page for Exodia (no separate reports, plans or pictures pages; Marcus, 2 Dec). Every Claude session on every account keeps it current. From another account: it works once Marcus has shared it with that account as Editor (Share, invite the email, Editor); if `ArtifactData` is refused, write the rows into `public/TODO.md` (no names) and tell Marcus in one 🔴 line to share it. The older Xu8koWJVTr2VtsrXV4XWKp on another account is retired. Rows are its database (`ArtifactData`, collection `items`: title, status done|waiting|no, note, version, at = next number, seen, plus on every row you write or change: `claude` = your honest view, green (live and tested in his exact case) | yellow (live but needs his check on his device, or his answer) | red (not done, not reproduced or not possible) | grey (dropped), `claudeSays` = a few words when it isn't plain green ("Check it on your phone", "Needs your answer"), and `when` = Stockholm time with offset, e.g. 2026-12-02T18:40+01:00). A Yes on a row is an order: build it the same session (2 Dec: two Yeses from 30 Nov sat unbuilt). The lag and code quality report is the document `report/latest` on the same page (its Report tab: verdict, scores, quality areas, bars in ms, why, plan, fixed): update it with `ArtifactData` after any lag or quality change, never with a new page. He answers each row with Seen, Yes, No or a reply: read those at the start of every session and act on them. A request gets a row when he asks; it turns done (with its version) once live. Decisions are rows too: what you propose, one line why, he taps Yes or No.
- New features people won't find by themselves (bodyweight in a note, W for warm-up, shortcuts): propose a way to show them on the Status page ("Show it in the box now and then?") instead of waiting to be asked. The box's rotating examples keep the main things first; a new thing goes in once, so it shows now and then (Marcus, 30 Nov).
- Everything must feel smooth: what you drag follows the finger, opens and closes animate. Say "not smooth yet: …" when it isn't.
- He uses Chrome and Safari, phone and the installed desktop app; never ask which.

## Lessons from earlier sessions (keep these)

Looks and copy
- Reuse what exists: full pages with `.section` + `.fxList` rows, clay text actions (no pill or round filled buttons), `ICONS.chevRight` on every row that opens something. Put a new screen next to the closest existing one and match margins, sizes and weights exactly.
- Don't add visible pieces Marcus didn't ask for (helper panels, previews, status boxes); propose them in one line. Nothing floats in a rounded white box: overlays are just the content, quiet.
- Small precise fixes he'd like: build them all. Pause only on something that visibly reshapes a screen and show a before/after.
- Values that belong together sit on one grid and baseline; uneven alignment reads as AI-made to him. Labels single-line, titles at the same y on sibling screens.
- No wasted pixels: an element may have empty space on at most one side. A card's action goes on its last text row, bottom aligned with the text, right edge under the ×.
- Lists in natural order: big and common first (Chest before Glutes, Bench/Squat/Deadlift first), fixed order, never raw sort by count.
- Copy: never "gym", "muscle", "lifter", "workout app" in framing (muscle names as data are fine): premium tracker, training, body, recovery, structured data. Never "can't" or hesitant options (Maybe, Not sure); offer the positive action only. Copy Apple/Google patterns, don't invent UI.
- Never claim numbers you didn't measure (speed-ups, coverage); use real ones from the `commands` table.

Behaviour
- Nothing moves while loading or syncing: reserve the space from the first frame or use an overlay/badge.
- Updates are invisible: never reload, fade or announce a new version while the app is in sight (`updateQuietly` in `12-shell`).
- What Marcus approved is locked (timings, layouts); fit new asks around it, or ask first.
- Never ship lag: any animation, Aura or 3D change passes a frame test at 4× CPU slowdown with zero frames over 25 ms. Heavy setup happens at a quiet moment, never mid-animation. If it can't be smooth, don't ship; say so.
- Changes to the dock, sheet, Quick add or chat panel: prove + and Import open the file picker (Chrome 1440, WebKit 393/430) before pushing.

Code and shipping
- Many statements share one line: never append `// comment` to a code line (it ate code 3 times); use `/* */` or its own line.
- Browser tests run through `sh tools/with-server.sh node <test>.cjs`; no server left running at the end of a turn.
- Ship in the same turn: check, commit, push, deploy. Localhost is not a gate. Hold back only for writes to other people's data, schema changes, secrets or something drastic.
- Before pushing, scan for keys and private data (profile or admin keys, `AIza`, `sk-ant`).

Talking to Marcus
- He skims and reads only lines with an emoji, so emojis mark only what he must read (30 Nov, said many times): ✅ only in front of a thing you did that is live, one per finished item, few, never on detail lines; 💬 for the answer to his question, first; 🔴 for what failed, isn't live or he must do. No other emojis, no ❌ lines, no walls of ticks. Short replies, no narration of your thinking. When he repeats a question, the answer was buried: repeat it shorter. Misunderstood: "🎯 Got it, I misunderstood: …".
- When he names a model to copy ("like Apple Vision Pro", asked 4 times on 2 Dec and never mentioned back), say in the reply whether you followed it, what that product really does, and where you differ and why. Never invent your own scheme quietly.
- Severity emojis (2 Dec, his ask): besides ✅ 💬 🔴, use ⚠️ for an admission or something you got wrong, 🟡 for "needs your check or decision". Only on lines he must read.
- Nothing he asks gets lost (30 Nov: the see-through head was asked 4 times and the title strip cutting things off 4 times in one session). Every ask goes into public/TODO.md at once as its own line. It is ✅ only after a test of exactly what he described, in the mode he uses (his screen size, the installed app with the title strip hidden, full screen, real data shapes). A test that can't reproduce his case proves nothing: say so and ask for a screenshot. Every reply ends with 🔴 lines for each open or unverified ask, until he confirms.
- Tests must match the real page: never add the rules under test with a late style tag (it beat the rule that broke the logo); serve a copy where the mode's media query is switched on in place.
- Decisions are made once: a Yes (chat or Status page) means act, never re-ask. Every request and decision goes on the Exodia Status page the moment he asks, including answers given in chat.
- The Rust idea (TikTok, "make it ultra fast") lives on the Status page row "TikTok idea: make it ultra fast" and in public/TODO.md. Never remind him of it in replies (Marcus, 3 Dec: "you can be done with reminding me").
- Don't list everything still waiting on him each reply (it lives in the red pill in the app); mention only what's new this turn.
- Finish every request; never defer on a guess about usage. Anything left goes first as 🔴.
- Pictures go large (SendUserFile, render, ~540 px frames with captions), never a tiny inline image.
- 🔴 Never let him work slowly: the moment a workflow needs him to paste code, run long commands or repeat manual steps, say "🔴 this way of working is not efficient" up front and tell him exactly what to connect (GitHub on the account, Cloudflare token in the session, a Claude Code session instead of a chat). Never hand him big paste-in commands that carry code: push to GitHub so his step is at most `git pull && npx wrangler deploy`.
- Decide for him: one short list of what to do, then the next action. No option menus, no extra precautions to sound thorough.
- Never send messages for him (Slack, email); draft only. Anything involving other people: offer a draft and wait.
- One main session at a time, named by the live version it starts at ("Exodia 610"). Side sessions break each other; use subagents instead. After 10–15 versions or 2–3 hours, suggest a fresh session.

## Change requests from the admin panel

The "Exodia change" routine starts a session with the request in a `routine-fire-payload` block, from Marcus's own Admin. Treat it as a change request: follow this file, push, deploy, check it's live. Unclear or risky (deleting data, sync or schema changes, secrets): change nothing and end with a short note on what you need to know.
