// Aura's song from the server: whole when asked for whole, in the exact pieces an iPhone asks for (it may stay silent without them,
// Marcus, 27 Dec), and 404 when there is none, so the app plays its own beat. A made-up song, src/worker.js on node.
// Use: node tools/song-check.cjs
const fs = require('fs'), os = require('os'), path = require('path');
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'exodia-song-')), copy = path.join(work, 'worker.mjs');
  const source = fs.readFileSync(path.join(__dirname, '../src/worker.js'), 'utf8').replace(/^import Anthropic .*$/m, 'const Anthropic = class {};'); /* no AI in this check */
  fs.writeFileSync(copy, source);
  const worker = (await import(copy)).default; fs.rmSync(work, { recursive: true, force: true });
  const song = Uint8Array.from({ length: 50000 }, (_, at) => at % 251), store = (kept) => ({ AURA: { get: async (name) => (name === 'current' ? null : kept) } }), fails = [];
  const ask = (range, kept = song.buffer) => worker.fetch(new Request('https://exodia.test/api/aura-song', { headers: range ? { range } : {} }), store(kept), {});
  const piece = async (range, status, from, to) => {
    const got = await ask(range), bytes = Buffer.from(await got.arrayBuffer()), said = got.headers.get('content-range');
    if (got.status !== status || !bytes.equals(Buffer.from(song.slice(from, to + 1))) || said !== (status === 206 ? `bytes ${from}-${to}/50000` : null) || got.headers.get('accept-ranges') !== 'bytes' || got.headers.get('content-type') !== 'audio/mpeg') fails.push(`${range || 'the whole song'}: ${got.status}, ${bytes.length} bytes, ${said}`);
  };
  await piece('', 200, 0, 49999); await piece('bytes=0-1', 206, 0, 1); await piece('bytes=0-49999', 206, 0, 49999); await piece('bytes=100-', 206, 100, 49999);
  await piece('bytes=-500', 206, 49500, 49999); await piece('bytes=49000-99999', 206, 49000, 49999); await piece('bytes=what', 200, 0, 49999);
  if ((await ask('bytes=60000-')).status !== 416) fails.push('past the end is not refused');
  if ((await ask('', null)).status !== 404) fails.push('no song is not 404: the app would not play its own beat');
  /* "Stronger" in everyone's Wrapped: only with an Exodia of your own, never while it is pulled back in Admin (Marcus, 30 Dec) */
  const me = 'f'.repeat(32), friend = 'a'.repeat(32), file = song.buffer, shut = { name: 'strong', launched_at: null }, wrap = [{ name: 'wrap', launched_at: 1 }, { name: 'opened-30-dec', launched_at: null }];
  const given = async (key, rows, method = 'GET') => {
    fs.mkdirSync(work, { recursive: true }); const own = path.join(work, `w${Math.random()}.mjs`); fs.writeFileSync(own, source); const fresh = (await import(own)).default; fs.rmSync(work, { recursive: true, force: true }); /* its own memory: the list of what is open is kept for half a minute */
    const DB = { prepare: (sql) => ({ all: async () => ({ results: rows }), bind: (id) => ({ first: async () => (/FROM profiles/.test(sql) && id === friend ? { id } : null) }) }) };
    const got = await fresh.fetch(new Request('https://exodia.test/api/wrap-song', { method, headers: key ? { 'x-exodia-key': key } : {} }), { ADMIN_PROFILE: me, DB, AURA: { get: async (name) => (name === `note-file:${me}:letter-7f709e093ecc` ? file : null) } }, {});
    return got.status === 200 ? `${(await got.arrayBuffer()).byteLength} ${got.headers.get('cache-control')}` : got.status;
  };
  const whole = '50000 private, no-store';
  for (const [what, want, ...how] of [['a friend', whole, friend, wrap], ['Marcus, also pulled back', whole, me, [...wrap, shut]], ['a friend, pulled back', 404, friend, [...wrap, shut]], ['a friend, launched again', whole, friend, [...wrap, { name: 'strong', launched_at: 2 }]], ['a friend without the Wrapped', 404, friend, wrap.slice(1)], ['an open link', 404, '', wrap], ['a made-up key', 404, 'b'.repeat(32), wrap], ['sending one', 405, friend, wrap, 'POST']]) { const got = await given(...how); if (got !== want) fails.push(`the Wrapped's song for ${what}: ${got}`); }
  if (fails.length) { console.log(`FAIL ${fails.join('; ')}`); process.exit(1); }
  console.log('ok   Aura\'s song comes whole and in pieces, the Wrapped\'s only to who has an Exodia');
})();
