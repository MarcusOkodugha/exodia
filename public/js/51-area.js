// The area you train in (Marcus, 29 Dec: "Everybody wanted to see where the twin is … share the zone they're in"): its name and the middle of
// it as the map has it (Södermalm, a town), never an address or where you stood. One question in plain words, once you have logged something
// and have friends: a yes lets the phone ask for its location, a no is kept. The same answer is a row under "What friends see", to change
// it any time. Which area is counted on this device, a day at a time: the one you log most days in is the one friends see. Feature `area`.
const AREA_KEY = () => `exodia.area.${syncState?.profile || 'new'}`, AREA_ASKS = 2;
const areaKept = () => { try { return JSON.parse(localStorage.getItem(AREA_KEY()) || '{}') || {}; } catch { return {}; } };
const areaKeep = (more) => { try { localStorage.setItem(AREA_KEY(), JSON.stringify({ ...areaKept(), ...more })); } catch { /* this visit only */ } };
/* the server says place: null for nobody asked yet; without the word at all it doesn't know of it, and nothing is shown */
const areaOn = () => featureOn('area') && featureOn('friends') && Boolean(navigator.geolocation) && !state.demo && !view.sandbox && view.social?.me?.place !== undefined;

// The area of a point: the closest part of a city, town or village on the map, else the nearest town of the world.
const areaAt = async ({ lat, lon }) => {
  const found = await streetsAsk({ lat, lon, near: true });
  if (found?.area) return found.area;
  await worldLoad(); let town = null, least = 60;
  for (const one of world?.towns || []) { const apart = earthApart({ lat, lon }, one); if (apart < least) { least = apart; town = one; } }
  return town && { name: town.name, lat: town.lat, lon: town.lon };
};
const areaHere = () => new Promise((done) => navigator.geolocation.getCurrentPosition(({ coords }) => areaAt({ lat: coords.latitude, lon: coords.longitude }).then(done, () => done(null)), ({ code }) => done(code === 1 ? 'no' : null), { maximumAge: 600000, timeout: 20000 }));
const areaSend = (place) => socialPost('/api/friends', { action: 'sharing', settings: {}, place }).then(({ ok, data }) => { if (ok) keepSocial(data); return ok; }, () => false);
// One more day in this area; the one with the most days is the one friends see.
const areaDay = (area) => {
  const days = areaKept().days || {}, iso = todayIso(), own = days[area.name] || { ...area, days: [] };
  days[area.name] = { ...own, days: [...new Set([...own.days, iso])].slice(-200) }; areaKeep({ days });
  const [{ name, lat, lon }] = Object.values(days).sort((one, two) => two.days.length - one.days.length || (one.days.at(-1) < two.days.at(-1) ? 1 : -1));
  return { name, lat, lon };
};
const AREA_NO = 'Your phone said no. Allow location for Exodia in the phone’s settings, then turn this on', AREA_LATER = 'Exodia couldn’t find your area just now. Try again in a moment';
let areaBusy = false;
const areaYes = async () => {
  if (areaBusy) return; areaBusy = true; areaKeep({ said: 'yes' }); view.areaSaid = 'Finding your area…'; renderSoon();
  const area = await areaHere(), ok = area?.name && await areaSend(areaDay(area)); areaBusy = false;
  view.areaSaid = ok ? '' : area === 'no' ? AREA_NO : AREA_LATER;
  return ok ? view.social.me.place : null;
};
const areaNo = async () => { areaKeep({ said: 'no', days: {} }); view.areaSaid = ''; const { me } = view.social, was = me.place; if (!was) return; me.place = null; render(); if (!await areaSend(null)) { me.place = was; view.areaSaid = 'You’re offline. Nothing changed'; render(); } };
// Later days: only where the phone already allows it, so it never asks again by itself.
let areaLook = 0;
const areaLogged = () => {
  if (!areaOn() || !view.social.me.place || Date.now() - areaLook < 1800000) return; areaLook = Date.now();
  navigator.permissions?.query({ name: 'geolocation' }).then(async ({ state: may }) => { if (may !== 'granted') return; const area = await areaHere(), place = area?.name && view.social?.me?.place && areaDay(area); if (place && place.name !== view.social.me.place?.name) areaSend(place); }).catch(() => {});
};

// The question, over the page as every message is: on Home, on a day you logged, never while you write, twice at most.
const showAreaOnce = () => {
  if (view.toast || view.route !== 'home' || view.composer || view.brain || onboarding() || !areaOn() || view.social.me.place || !friendsList().length) return;
  const { said, asked = 0, day } = areaKept(), today = todayIso();
  if (said || asked >= AREA_ASKS || day === today || !state.sessions.some(({ date, exercises }) => date === today && exercises.length)) return;
  areaKeep({ asked: asked + 1, day: today });
  view.toast = { kind: 'ask', title: 'Show your friends where you train?', text: 'They see the area, like Södermalm. Never the address.', pinned: true, no: { label: 'No', action: 'area-no' }, act: { label: 'Yes', action: 'area-yes' } };
};
const areaRow = () => {
  if (!areaOn()) return '';
  const { place } = view.social.me;
  return `<button class="fxSet" role="switch" aria-checked="${Boolean(place)}" data-action="area-switch"><span class="fxSetText"><b>Where you train</b><small>${esc(view.areaSaid || (place ? `${place.name}. Only the area, never the address` : 'Only the area, never the address'))}</small></span><i class="fxSwitch" aria-hidden="true"></i></button>`;
};
const areaTap = async (action) => {
  if (action === 'area-switch') { if (view.toast?.area) view.toast = null; if (view.social.me.place) areaNo(); else { await areaYes(); render(); } return; }
  view.toast = null;
  if (action === 'area-no') { areaNo(); render(); return; }
  view.toast = { kind: 'info', title: 'Finding your area…', text: 'Only its name goes to your friends' }; const mine = view.toast; render();
  const place = await areaYes(); if (view.toast && view.toast !== mine) return; /* something else came meanwhile */
  const said = view.toast = place ? { kind: 'info', area: true, title: `Your friends see ${place.name}`, text: 'Change it any time under Settings, What friends see' } : { kind: 'info', title: 'Your area isn’t shown', text: view.areaSaid };
  renderSoon(); setTimeout(() => { if (view.toast === said) clearToast(); }, 5000);
};
