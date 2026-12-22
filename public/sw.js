const CACHE = 'exodia-v774';
const BUILT = '2026-12-22T23:18'; // when this version shipped (Stockholm time): bump with CACHE
const PIECES = ['palm', 'thumb-left', 'index', 'middle', 'ring', 'thumb-right'].flatMap((name) => [`/fist/${name}-line.png`, `/fist/${name}-fill.png`]);
const SHELL = ['/', '/theme.css', '/styles.css', '/brain.css', '/notes.css', '/earth.css', '/fonts/sans.woff2', '/fonts/serif.woff2', '/js/01-core.js', '/js/02-history.js', '/js/03-days.js', '/js/04-exodia-card.js', '/js/05-recovery.js', '/js/06-body.js', '/js/07-admin.js', '/js/08-settings.js', '/js/09-strength.js', '/js/10-ask.js', '/js/11-dock.js', '/js/12-shell.js', '/js/13-friends.js', '/js/21-brain.js', '/js/22-brain-home.js', '/js/23-earth.js', '/js/24-calendar.js', '/js/25-travels.js', '/js/26-doors.js', '/js/27-rooms.js', '/js/28-week.js', '/js/29-inside.js', '/inside3d.js', '/streets.js', '/js/14-render.js', '/js/15-logging.js', '/js/16-import.js', '/js/17-send.js', '/js/17a-plans.js', '/js/17b-notes.js', '/js/17c-notemap.js', '/js/17d-notesync.js', '/js/17e-made.js', '/js/18-actions.js', '/js/19-inputs.js', '/js/20-gestures.js', '/manifest.webmanifest', '/changes.json', '/body3d.js', '/brain3d.js', '/earth3d.js', '/smoke.js', '/head-light.webp', '/head-dark.webp', '/favicon-64.png', '/logo.png', '/logo-blue.png', '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png', '/apple-touch-icon.png', '/hamsa-512.png', '/hamsa-512-blue.png', '/hamsa-mask.png', '/hamsa-mask-back.png', ...PIECES];

self.addEventListener('install', (event) => {
  // Every file straight from the server (never the browser's own cache), so a version is one complete, matching set.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// The 3D body's big files (the 2 MB model and three.js, pinned to one version) keep their own cache that a new
// version of the app doesn't empty, so after an update the body still opens straight from the phone. Bump the
// number here only when the model itself changes.
const BIG = 'exodia-3d-1';
const STREETS = 'exodia-streets-1'; // squares of the street map (streets.js)
const STILLS = 'exodia-still-3'; // the still picture of this phone's own figure (js/22-brain-home.js), kept between versions
const big = (url) => url.pathname.startsWith('/models/') || url.href.startsWith('https://cdn.jsdelivr.net/npm/three@0.170.0/');

// Takes over at once; old copies are cleared after, so the open app isn't kept waiting for that.
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
  caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key !== BIG && key !== STILLS && key !== STREETS).map((key) => caches.delete(key)))).catch(() => {});
});

// Everything the app needs opens straight from the phone; the network only refreshes the copy for next time.
// A new deploy installs a new worker with a fresh copy, which the next open uses, so the page never reloads.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'GET' && big(url)) {
    event.respondWith(caches.open(BIG).then(async (cache) => (await cache.match(event.request)) || fetch(event.request).then((response) => {
      if (response.ok) cache.put(event.request, response.clone());
      return response;
    })));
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
  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(key, { ignoreSearch: event.request.mode === 'navigate' });
    if (cached) return cached;
    return fetch(event.request).then((response) => {
      if (response.ok && event.request.mode !== 'navigate') cache.put(event.request, response.clone());
      return response;
    }).catch(() => cache.match('/'));
  }));
});

// The open page asks which version it runs, so "What's new" shows the notes for exactly that version.
self.addEventListener('message', (event) => {
  if (event.data === 'version') event.source?.postMessage({ version: Number(CACHE.split('-v')[1]), built: BUILT });
});

// Notifications: the push carries nothing, so ask Exodia what happened and show that. Tapping one opens exactly
// there (the planned day, or the friend), in the open app if there is one.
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
