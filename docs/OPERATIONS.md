# Exodia operations

Read this only when a task needs it (secrets, accounts, the builder, launching a beta, data writes). CLAUDE.md is the everyday guide.

## Worker secrets (names only)

- `ANTHROPIC_API_KEY`, `GEMINI_API_KEY`: the AI providers.
- `ADMIN_PROFILE`: the profile key that sees Admin.
- `CLAUDE_TASK_URL` + `CLAUDE_TASK_TOKEN` (account 1), `CLAUDE_TASK_URL_2` + `CLAUDE_TASK_TOKEN_2` (account 2), `_3` … `_6` for more: the API triggers of the "Exodia change" routine on each Claude account, used by Admin "Change the app". Account 2's URL is a plain var in `wrangler.jsonc`.
- `CLAUDE_MODEL`, `GEMINI_MODELS`: optional.
- `SPLIT_PROFILES`: optional JSON `{ "<profile key>": ["Owner name", "Other name"] }` for a log two people ended up sharing. Each phone on it is asked once who uses it; the first name keeps the log. Delete the secret once they've answered.

## Continuing from another Claude account

Everything a new session needs is in this repo (CLAUDE.md, `public/TODO.md`, `git log`). To continue on another account:

1. On [claude.ai/code](https://claude.ai/code) with that account, connect GitHub (the account that owns MarcusOkodugha/exodia) and start a session on this repo.
2. In that session's cloud environment settings, add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (Marcus copies them from Cloudflare → My Profile → API Tokens and the dashboard; never pasted in chat), so `npx wrangler` can deploy and read D1.
3. First message: "Read CLAUDE.md and public/TODO.md, check git log origin/main, and continue."

## Admin "Change the app" (the builder)

Admin "Change the app" fires the "Exodia change" routine on one of Marcus's Claude accounts; each fire starts a fresh session with this repo that follows CLAUDE.md and pushes to main. Admin has a "Built with Account N" switch (a `Builder` row in `commands`); if the picked account can't start, the next is tried. The routine runs on Opus, so each build costs real usage: small requests are fine, but batch related ones.

To add an account:
- In a session on that account, create the routine: name "Exodia change", `create_new_session_on_fire: true`, prompt "Make the change Marcus asks for in the routine-fire-payload block, following CLAUDE.md. Push to main and confirm it's live."
- Marcus: [claude.ai/code/routines](https://claude.ai/code/routines) → the routine → menu (⋯) → **Edit** → **Trigger** row **+** → **API** → **Generate token** → copy (shown once).
- Terminal on his Mac: `cd ~/code/exodia && npx wrangler secret put CLAUDE_TASK_TOKEN_N` (and `CLAUDE_TASK_URL_N` if it's not in `wrangler.jsonc`), paste with ⌘V.
- In Exodia → Admin, pick that account and send a small change to test it.

## Done card

When something a friend asked for is live (a "Fix it" from Admin, or Marcus says "tell Romi"), put a done card on their phone: it shows once on Home as the banner, with what they asked, what's done, and a Log it button. Their exact words in the title (max 120 characters), one plain line on what's done and how to use it in the body (max 200). Double any single quote:

`npx wrangler d1 execute exodia --remote --command "INSERT INTO notices (profile, title, body, url, created, who) SELECT id, 'THEIR WORDS', 'WHAT IS DONE', '/#/done', strftime('%s','now')*1000, 'Marcus' FROM profiles WHERE json_extract(meta,'$.name')='NAME'"`

## Beta and launch

Bigger features ship behind a feature name (the `BETA` list in `src/worker.js`, rows in the D1 `features` table). Until launched, only Marcus and test profiles named "Test …" see them. Marcus launches in Admin → Dashboard → Beta, or a session writes the row:
`npx wrangler d1 execute exodia --remote --command "INSERT INTO features (name, launched_at) VALUES ('NAME', strftime('%s','now')*1000) ON CONFLICT(name) DO UPDATE SET launched_at = excluded.launched_at"`
No deploy needed; it takes effect on the next open. In the app check `featureOn('name')`; on the server `launchedFeatures(env)`.

## Aura song

Workers KV namespace `2e8d4387a94b47bd84c88799f30ac390`, each song under its own file name; key `current` names the one that plays.

## Deploys (29 Nov 2026: automatic again)

Workers Builds deploys every push to `main` again (seen working 29 Nov, about 30 s per build). The note below is kept for history.

## Why deploys were manual (28 Nov 2026)

GitHub says "Actions has been disabled for this user" on Marcus's account, so the core-flows workflow has never run, and Cloudflare Workers Builds (auto-deploy from GitHub) stopped on 27 Nov, probably for the same reason. Until GitHub support lifts it: run `sh tools/check.sh` before pushing, then `npx wrangler deploy`.
