const CACHE = 'exodia-v1193';
const BUILT = '2027-01-02T15:12'; // when this version shipped (Stockholm time): bump with CACHE
const FROM = ''; // where this version's files stand on the server: the deploy writes '/fast' here for Marcus's devices (tools/lanes.cjs)
const PIECES = ['palm', 'thumb-left', 'index', 'middle', 'ring', 'thumb-right'].flatMap((name) => [`/fist/${name}-line.png`, `/fist/${name}-fill.png`]);
const SHELL = ['/', '/theme.css', '/styles.css', '/brain.css', '/notes.css', '/earth.css', '/fonts/sans.woff2', '/fonts/serif.woff2', '/js/01-core.js', '/js/02-history.js', '/js/03-days.js', '/js/04-exodia-card.js', '/js/05-recovery.js', '/js/06-body.js', '/js/07-admin.js', '/js/08-settings.js', '/js/09-strength.js', '/js/10-ask.js', '/js/11-dock.js', '/js/12-shell.js', '/js/13-friends.js', '/js/21-brain.js', '/js/22-brain-home.js', '/js/23-earth.js', '/js/24-calendar.js', '/js/25-travels.js', '/js/26-doors.js', '/js/27-rooms.js', '/js/28-week.js', '/js/29-inside.js', '/js/30-hover.js', '/js/31-memory.js', '/js/33-mind.js', '/js/34-guide.js', '/js/35-timeline.js', '/js/36-tree.js', '/js/37-brief.js', '/js/38-moment.js', '/js/39-says.js', '/js/40-decide.js', '/js/41-music.js', '/js/42-read.js', '/js/43-shows.js', '/js/43-missed.js', '/js/44-corner.js', '/js/45-find.js', '/js/46-projects.js', '/js/46-wrap.js', '/js/47-share.js', '/js/47a-picture.js', '/js/48-plates.js', '/js/49-built.js', '/js/50-weighs.js', '/js/51-area.js', '/js/51-mission.js', '/js/52-song.js', '/js/52-wrap-friends.js', '/js/53-login.js', '/js/53-chapters.js', '/js/54-box-up.js', '/js/55-menus.js', '/js/56-routes.js', '/sand.js', '/inside3d.js', '/streets.js', '/js/14-render.js', '/js/15-logging.js', '/js/16-import.js', '/js/17-send.js', '/js/17a-plans.js', '/js/17b-notes.js', '/js/17d-notesync.js', '/js/17e-made.js', '/js/17f-read.js', '/js/17g-files.js', '/js/17h-write.js', '/js/17i-ideas.js', '/js/18-actions.js', '/js/19-inputs.js', '/js/20-gestures.js', '/manifest.webmanifest', '/changes.json', '/body3d.js', '/brain3d.js', '/lift3d.js', '/earth3d.js', '/smoke.js', '/film.js', '/hands-worker.js', '/head-light.webp', '/head-dark.webp', '/favicon-64.png', '/logo.png', '/logo-blue.png', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/hamsa-512.png', '/hamsa-512-blue.png', '/hamsa-mask.png', '/hamsa-mask-back.png', ...PIECES];

// A version is one complete, matching set of files. /files.json (made at every deploy by tools/seal.cjs) says exactly what
// each file must hold, so a file this phone already has is taken from the phone and only what changed is downloaded. Every
// piece is checked before it goes in, and kept if the app closes halfway: the next opening carries on from there. '/' goes in
// last: a set that has it is whole. Anything that doesn't match stops the install, and the version you have stays as it is.
const setNumber = (name) => Number((/^exodia-v(\d+)$/.exec(name) || [])[1]) || 0;
const setsBefore = async () => (await caches.keys()).filter((name) => setNumber(name) && name !== CACHE).sort((a, b) => setNumber(b) - setNumber(a));
const printOf = async (response) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer()))].slice(0, 12).map((byte) => byte.toString(16).padStart(2, '0')).join('');
/* a file of this very version from the server. From /fast it is handed over without that address, or a style would look for its fonts there. */
const bare = (response) => (FROM ? new Response(response.body, { status: response.status, statusText: response.statusText, headers: response.headers }) : response);
const own = async (path, options) => (path === '/manifest.webmanifest' ? fetch(path, options) : bare(await fetch(FROM + path, options)));
/* A device in the fast lane that is handed everyone's older version (its cookie got lost) keeps the newer one it has. */
const olderThanMine = async () => !FROM && Boolean(await caches.match('/lane', { cacheName: PAGES })) && (await setsBefore()).some((name) => setNumber(name) > setNumber(CACHE));
const installSet = async () => {
  if (await olderThanMine()) throw new Error('This device has a newer version');
  const cache = await caches.open(CACHE);
  const asked = await fetch(`${FROM}/files.json`, { cache: 'no-store' });
  /* No list on the server (a deploy without it): every file straight from there, as before. */
  if (asked.status === 404) return cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })));
  const list = await asked.json();
  if (list.version !== CACHE) throw new Error('The server is between two versions'); /* tried again at the next check */
  const older = await Promise.all((await setsBefore()).map((name) => caches.open(name)));
  const bring = async (path) => {
    const print = list.files[path];
    if (print) for (const [index, from] of [cache, ...older].entries()) {
      const had = await from.match(path);
      if (!had || await printOf(had.clone()) !== print) continue;
      if (index) await cache.put(path, had);
      return;
    }
    const got = await own(path, { cache: 'no-cache' });
    if (!got.ok || (print && await printOf(got.clone()) !== print)) throw new Error(`${path} is not this version's`);
    await cache.put(path, got);
  };
  await Promise.all(SHELL.filter((path) => path !== '/').map(bring));
  await cache.put('/files.json', new Response(JSON.stringify(list))); /* which 3D models belong to this version (modelOf) */
  await bring('/');
  await bringModels(list.models || {});
  if (FROM) await (await caches.open(PAGES)).put('/lane', new Response('fast'));
};
self.addEventListener('install', (event) => event.waitUntil(installSet().then(() => keepOpenPages().catch(() => {})).then(() => self.skipWaiting())));

// A page keeps the files of the version it opened with until it reloads, also those it loads late (the 3D body, the brain).
// Pages open when a new version takes over are written down here with their set, just before it does (Chrome can ask the new
// worker for files before its activate event), and that set stays while they live.
const PAGES = 'exodia-pages';
const pageSets = new Map();
let noted = Promise.resolve(); /* while taking over: the open pages are being written down */
const setOf = (id) => {
  if (!id) return Promise.resolve(CACHE);
  if (!pageSets.has(id)) pageSets.set(id, noted.then(() => caches.match(`/page/${id}`, { cacheName: PAGES })).then((kept) => kept?.json()).then((kept) => kept?.set || CACHE).catch(() => CACHE));
  return pageSets.get(id);
};
const keepSet = async (id, set) => (await caches.open(PAGES)).put(`/page/${id}`, new Response(JSON.stringify({ set, at: Date.now() })));
const openPages = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
const keepOpenPages = async () => {
  const pages = await openPages();
  if (!pages.length) return;
  const kept = await caches.open(PAGES);
  let last = '';
  for (const name of await setsBefore()) if (setNumber(name) < setNumber(CACHE) && await caches.match('/', { cacheName: name })) { last = name; break; }
  if (last) await Promise.all(pages.map(async (page) => { if (!await kept.match(`/page/${page.id}`)) await keepSet(page.id, last); }));
};
const tidySets = async () => {
  const kept = await caches.open(PAGES), living = new Set((await openPages()).map((page) => page.id)), needed = new Set([CACHE, BIG, STILLS, STREETS, PAGES]);
  for (const request of (await kept.keys()).filter((one) => one.url.includes('/page/'))) {
    const { set, at } = await (await kept.match(request)).json();
    if (living.has(request.url.split('/page/')[1]) || Date.now() - at < 60000) needed.add(set); else await kept.delete(request);
  }
  await Promise.all((await caches.keys()).filter((name) => !needed.has(name) && setNumber(name) <= setNumber(CACHE)).map((name) => caches.delete(name)));
  await tidyModels([...needed].filter(setNumber));
};

// The saved copy was thrown away (the phone was full, or the rescue in index.html): it's put back whole, for opening offline.
const mendSet = async () => { if (!await caches.match('/', { cacheName: CACHE })) await installSet(); };

// The 3D body's big files (the models and three.js, pinned to one version) keep their own cache that a new version of the app
// doesn't empty, so after an update the body still opens straight from the phone. A model is kept under its fingerprint from
// files.json, so a changed one arrives by itself, with the version it belongs to. Until v880 it was kept under its name alone:
// a phone that had the brain from 23 Dec never got the new map, and To do lay on both sides under its new name (Marcus, 27 Dec).
const BIG = 'exodia-3d-1';
const STREETS = 'exodia-streets-1'; // squares of the street map (streets.js)
const STILLS = 'exodia-still-8'; // the still picture of this phone's own figure (js/22-brain-home.js), kept between versions
const big = (url) => url.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/');
const modelsOf = async (set) => (await (await caches.match('/files.json', { cacheName: set }))?.json())?.models || {}; /* none: a version from before v880, or a server without the list */
/* the saved copy of exactly this model, also one saved under its name alone, when it is the right one */
const modelKept = async (cache, path, print) => {
  const kept = await cache.match(`${path}?${print}`); if (kept) return kept;
  const plain = await cache.match(path); if (!plain || await printOf(plain.clone()) !== print) return null;
  await cache.put(`${path}?${print}`, plain.clone()); return plain;
};
const modelOf = async (path, set) => {
  const cache = await caches.open(BIG), print = (await modelsOf(set))[path], kept = print ? await modelKept(cache, path, print) : await cache.match(path);
  if (kept) return kept;
  const got = await own(path, { cache: 'no-cache' });
  if (got.ok && (!print || await printOf(got.clone()) === print)) await cache.put(print ? `${path}?${print}` : path, got.clone()).catch(() => {}); /* a full phone still shows it */
  return got;
};
/* A model this phone uses is there before the version opens, also for offline. Failing here never holds a version back: modelOf brings it later. */
const bringModels = async (models) => {
  const cache = await caches.open(BIG);
  await Promise.all(Object.entries(models).map(async ([path, print]) => { if (await cache.match(path, { ignoreSearch: true }) && !await modelKept(cache, path, print)) await modelOf(path, CACHE); }).map((one) => one.catch(() => {})));
};
/* the still picture and the film were made of the models this phone had then: with other models they go, before the page can show them */
const stillsFit = async () => {
  const now = JSON.stringify(await modelsOf(CACHE)), cache = await caches.open(STILLS), was = await (await cache.match('/still/models'))?.text();
  if (was === now) return;
  await Promise.all((await cache.keys()).map((one) => cache.delete(one)));
  await cache.put('/still/models', new Response(now));
};
const tidyModels = async (sets) => {
  const cache = await caches.open(BIG), lists = await Promise.all(sets.map(modelsOf)), wanted = new Set(lists.flatMap((list) => Object.entries(list).map(([path, print]) => `${path}?${print}`)));
  const mine = (await cache.keys()).map((request) => new URL(request.url)).filter((url) => url.origin === location.origin), there = new Set(mine.map((url) => url.pathname + url.search));
  if (!wanted.size) return;
  /* one saved under its name alone stays while an older version is open, or until its own copy is there */
  const old = lists.some((list) => !Object.keys(list).length);
  await Promise.all(mine.filter((url) => (url.search ? !wanted.has(url.pathname + url.search) : !old && [...there].some((one) => wanted.has(one) && one.startsWith(`${url.pathname}?`)))).map((url) => cache.delete(url.pathname + url.search)));
};

// Takes over at once; old copies are cleared after, so the open app isn't kept waiting for that.
self.addEventListener('activate', (event) => {
  noted = keepOpenPages().catch(() => {});
  pageSets.clear();
  event.waitUntil(noted.then(() => self.clients.claim()));
  noted.then(tidySets).catch(() => {});
});

// Everything the app needs opens straight from the phone. A new deploy installs a new worker with its own set, which the
// next open uses.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && big(url)) {
    event.respondWith(caches.open(BIG).then(async (cache) => (await cache.match(event.request)) || fetch(event.request).then((response) => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    })));
    return;
  }
  if (event.request.method === 'GET' && url.origin === location.origin && url.pathname.startsWith('/models/')) {
    event.respondWith(setOf(event.clientId).then((set) => modelOf(url.pathname, set)));
    return;
  }
  if (url.origin === location.origin && url.pathname.startsWith('/still/')) {
    event.respondWith(caches.open(STILLS).then((cache) => cache.match(url.pathname)).then((picture) => picture || Response.error()));
    return;
  }
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/lab/') || url.pathname === '/TODO.md') return;
  const key = event.request.mode === 'navigate' ? '/' : event.request;
  // Each version is sealed (Marcus, 30 Nov: "is the way we update breaking the app?"): a version only ever serves the
  // files it installed with. It used to refresh its copy from the server in the background, file by file, so after a
  // deploy one open could mix new and old files of the same app (a new 11-dock.js with an old 06-body.js). A new
  // version now arrives only as a whole: the new worker installs every file at once and takes over.
  if (event.request.mode === 'navigate' && event.resultingClientId && (self.registration.installing || self.registration.waiting)) event.waitUntil(keepSet(event.resultingClientId, CACHE)); /* opening just as a new version takes over */
  event.respondWith((event.request.mode === 'navigate' ? stillsFit().catch(() => {}).then(() => CACHE) : setOf(event.clientId)).then((set) => caches.open(set)).then(async (cache) => {
    const cached = await cache.match(key, { ignoreSearch: event.request.mode === 'navigate' });
    if (cached) return cached;
    /* one that comes late and isn't in the set (places.txt): this version's own, else everyone's */
    const late = FROM && event.request.mode !== 'navigate' && url.pathname !== '/sw.js' ? own(url.pathname).then((response) => (response.ok ? response : fetch(event.request))) : fetch(event.request);
    return late.then((response) => {
      if (response.ok && event.request.mode !== 'navigate') cache.put(event.request, response.clone());
      return response;
    }).catch(() => cache.match('/'));
  }));
});

// The open page asks which version it runs, so "What's new" shows the notes for exactly that version.
self.addEventListener('message', (event) => {
  if (event.data === 'version') event.waitUntil(setOf(event.source?.id).then((set) => event.source?.postMessage({ version: setNumber(set), built: set === CACHE ? BUILT : '' })).then(tidySets).then(mendSet).catch(() => {}));
});

// Notifications: the push carries nothing, so ask Exodia what happened and show that. Tapping one opens exactly
// there (the planned day, or the friend), in the open app if there is one.
// A notification also wakes this worker while Exodia is closed: the moment to fetch a new version, so it's there when you open.
// Android's installed app is woken for it now and then too (periodicsync, asked for in 20-gestures).
const lookForNew = (event) => event.waitUntil(self.registration.update().catch(() => {}));
self.addEventListener('periodicsync', lookForNew);
self.addEventListener('push', lookForNew);
self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    const subscription = await self.registration.pushManager.getSubscription();
    let notices = [];
    try {
      const response = await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'latest', endpoint: subscription?.endpoint }) });
      notices = (await response.json()).notices || [];
    } catch { /* offline: show the plain one below */ }
    if (!notices.length) notices = [{ id: 0, title: 'Exodia', body: 'Something changed in Train together.', url: '/#/together' }];
    // One notice per workout and one for friend requests: a newer one about the same plan replaces the older one,
    // so the phone shows a short stack, never a pile of changes to the same day.
    const tagOf = (notice) => (/\/together\/(\d{4}-\d{2}-\d{2})/.exec(notice.url || '')?.[1] ? `exodia-plan-${/\/together\/(\d{4}-\d{2}-\d{2})/.exec(notice.url)[1]}` : /friends|\/friend\//.test(notice.url || '') ? `exodia-friend-${notice.title}` : `exodia-${notice.id}`);
    await Promise.all(notices.reverse().map((notice) => self.registration.showNotification(notice.title, { body: notice.body, tag: tagOf(notice), renotify: true, icon: '/icon-192.png', badge: '/favicon-64.png', data: { url: notice.url } })));
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((client) => new URL(client.url).origin === self.location.origin);
    if (open) {
      await open.focus();
      open.postMessage({ open: url });
      return;
    }
    await self.clients.openWindow(url);
  })());
});
