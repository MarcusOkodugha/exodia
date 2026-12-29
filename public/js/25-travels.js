// Where you have been, on the Earth: a flight or a place in a note ("Flight Stockholm to Rome 5 Sep 2025, back 9 Sep"),
// flights pasted a line each, and, only if you turn it on in Settings, the town you are in when you write or log.
// Here: reading a trip out of a note, the list of trips, the small Earth beside what has a place, the location switch.
// The drawing is in earth3d.js, the page in 23-earth.js, your week on the streets in 28-week.js.
const TRIP_WORD = /(?<!\p{L})(?:flights?|flew|flown|fly|flying|landed|boarding|flyg|flyger|flög|flugit|landade)(?!\p{L})/iu;
const BEEN_WORD = /(?<!\p{L})(?:was|were|been|visited|went|stayed|arrived|came|i'?m in|i am in|we'?re in|landed|var|varit|besökte|åkte|bodde|kom)(?!\p{L})/iu;
const PLAN_WORD = /^\s*(?:book|boka|buy|köp|check|find|hitta|look|search|sök|cheap|compare|cancel|avboka)(?!\p{L})/iu;
const HOME_AGAIN = /(?<!\p{L})(?:back|home|return(?:s|ing|ed)?|hem|hemresa|tillbaka|åter)(?!\p{L})/iu;
const NOT_CODE = /^(?:JAN|FEB|MAR|APR|MAY|MAJ|JUN|JUL|AUG|SEP|OCT|OKT|NOV|DEC|DEK|MON|TUE|WED|THU|FRI|SAT|SUN|THE|AND|FOR|RDL|OHP|RPE|PRS|SBD|EUR|SEK|USD|GBP|UTC|CET)$/;
const SETS_SAID = /\d\s*[x×*]\s*\d|\d\s*kg\b/i;
/* words that are also towns: only a place when they are written as one, after a word that leads to a place */
const ALSO_WORD = new Set(['nice', 'reading', 'mobile', 'bath', 'split', 'best', 'most', 'man', 'bar', 'of', 'orange', 'corona', 'victoria', 'male', 'same', 'bergen', 'lund', 'kalmar', 'santiago', 'hamilton', 'jackson', 'aurora', 'phoenix', 'ass', 'hall', 'gap', 'dover', 'chester', 'lincoln', 'georgia', 'jordan', 'chad', 'turkey']);
const placeKey = (text) => String(text).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').replace(/ø/g, 'o').replace(/[’']/g, '').trim();

// ----- The places of the world (places.txt), fetched the first time something you wrote could have one -----
let world = null, worldAsked = null;
const worldRead = (text) => {
  const names = new Map(), codes = new Map(), towns = [], lands = new Map();
  for (const line of text.split('\n')) {
    const [kind, name, others, lat, lon, land] = line.split('|');
    const place = { name, lat: Number(lat), lon: Number(lon), land };
    if (kind === 'a') { codes.set(name, { ...place, name: others, code: name }); continue; }
    if (kind === 'n') { lands.set(land, name); place.whole = true; } else towns.push(place);
    for (const one of [name, ...others.split(',')]) { const key = placeKey(one); if (key && !names.has(key)) names.set(key, place); }
  }
  return { names, codes, towns, lands };
};
const worldLoad = () => (worldAsked ||= fetch('/places.txt').then((response) => (response.ok ? response.text() : Promise.reject(new Error('places')))).then((text) => { world = worldRead(text); }).catch(() => { worldAsked = null; }));
const placeKept = ({ name, lat, lon, land, code, whole }) => ({ name, lat, lon, ...(code ? { code } : {}), ...(whole ? { whole } : { land: world?.lands.get(land) || '' }) });
const earthApart = (one, two) => { const r = EARTH_RAD, c = Math.sin(one.lat * r) * Math.sin(two.lat * r) + Math.cos(one.lat * r) * Math.cos(two.lat * r) * Math.cos((one.lon - two.lon) * r); return Math.acos(Math.max(-1, Math.min(1, c))) * 6371; };
const samePlace = (one, two) => one.name === two.name || (!one.whole && !two.whole && earthApart(one, two) < 25);
const isHome = (place) => earthApart(place, EARTH_PLACE) < 60;

// ----- Reading a trip -----
// Every date in a line, with its year when it is said. Without one: the nearest that fits, back in time for what has been.
let tripDatesSaid = null;
const tripDatesIn = () => (tripDatesSaid ||= new RegExp(`(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})[./](\\d{1,2})[./](\\d{4})|(?<![\\p{L}\\p{N}:])(?:(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:-|–|to|till)\\s*)?(\\d{1,2})(?:st|nd|rd|th|:?e)?(?:\\s+of)?\\s+(${MONTH_SAID})\\.?(?![\\p{L}])(?:,?\\s+(\\d{4}))?|(?<![\\p{L}])(${MONTH_SAID})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\p{L}\\p{N}:])(?:,?\\s+(\\d{4}))?`, 'giu'));
const tripDates = (text, wrote = Date.now(), been = false) => {
  const found = [], put = (year, month, day, index, end) => { if (month >= 1 && month <= 12 && day >= 1 && day <= 31) found.push({ year: Number(year) || 0, month: Number(month), day: Number(day), index, end }); };
  const monthOf = (said) => MONTH_KEYS.findIndex((key) => new RegExp(`^${key}`, 'i').test(said)) + 1;
  for (const hit of String(text).matchAll(tripDatesIn())) {
    const end = hit.index + hit[0].length;
    if (hit[1]) put(hit[1], hit[2], hit[3], hit.index, end);
    else if (hit[4]) put(hit[6], hit[5], hit[4], hit.index, end);
    else if (hit[8]) { if (hit[7]) put(hit[10], monthOf(hit[9]), hit[7], hit.index, end); put(hit[10], monthOf(hit[9]), hit[8], hit.index, end); }
    else put(hit[13], monthOf(hit[11]), hit[12], hit.index, end);
  }
  const said = found.find((one) => one.year)?.year || found.findLast?.((one) => one.year)?.year || 0, near = new Date(wrote).getFullYear();
  const iso = (year, { month, day }) => `${year}-${pad(month)}-${pad(day)}`;
  let last = '';
  return found.map((one) => {
    let year = one.year || said;
    if (!year) {
      const years = [near - 1, near, near + 1].filter((each) => !been || Date.parse(iso(each, one)) <= wrote);
      year = years.sort((a, b) => Math.abs(Date.parse(iso(a, one)) - wrote) - Math.abs(Date.parse(iso(b, one)) - wrote))[0];
    }
    let day = iso(year, one);
    if (!one.year && last && day < last) day = iso(year + 1, one);
    last = day;
    return { iso: day, index: one.index, end: one.end };
  }).filter((one) => isoDate(parseIso(one.iso)) === one.iso);
};
// The places in a line, in the order they stand. A code (ARN) counts only beside a flight or another code.
const placesIn = (text, flight, strict = false) => {
  const found = [], words = [...text.matchAll(/[\p{L}][\p{L}'’.]*(?:-[\p{L}]+)*/gu)];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i][0], index = words[i].index;
    if (/^[A-Z]{3}$/.test(word) && !NOT_CODE.test(word) && flight) { const place = world.codes.get(word); if (place) { found.push({ place, index, end: index + 3 }); continue; } }
    if (/^[A-Z]{3}(?:-[A-Z]{3})+$/.test(word)) { let at = index; for (const code of word.split('-')) { const place = world.codes.get(code); if (place) found.push({ place, index: at, end: at + 3 }); at += 4; } continue; }
    let hit = null;
    for (let many = Math.min(4, words.length - i); many && !hit; many -= 1) {
      const last = words[i + many - 1], said = text.slice(index, last.index + last[0].length);
      if (/[\n,;:!?]/.test(said)) continue;
      const parts = many === 1 && said.includes('-') && !world.names.has(placeKey(said)) ? said.split('-') : null;
      if (parts?.every((part) => /^\p{Lu}/u.test(part) && world.names.has(placeKey(part)))) { let at = index; for (const part of parts) { found.push({ place: world.names.get(placeKey(part)), index: at, end: at + part.length }); at += part.length + 1; } hit = { skip: 1 }; break; }
      const key = placeKey(said.replace(/\.$/, '').replace(/['’]s$/, '')), place = world.names.get(key);
      if (!place) continue;
      const before = text.slice(0, index), led = /(?:^|[\s(])(?:in|at|to|from|via|near|visited|i|till|från|nära|genom|besökte)\s*$|[-–>→,]\s*$/i.test(before), big = /^\p{Lu}/u.test(said);
      if (ALSO_WORD.has(key) || strict ? (big || flight) && led : big || (flight && led && key.length > 3)) hit = { skip: many, place, index, end: index + said.length };
    }
    if (hit) { if (hit.place) found.push(hit); i += hit.skip - 1; }
  }
  /* "Gdańsk, Poland": the country only says where the town is */
  return found.filter(({ place }, at) => !(place.whole && [found[at - 1], found[at + 1]].some((other) => other && !other.place.whole && other.place.land === place.land)));
};
// A line that is a flight by its looks, before the places are here: a flight word or two codes, and a day.
const flightLine = (line) => !SETS_SAID.test(line) && !PLAN_WORD.test(line) && ((TRIP_WORD.test(line) && /\p{Lu}/u.test(line)) || [...line.matchAll(/(?<![\p{L}\p{N}])[A-Z]{3}(?![\p{L}\p{N}])/gu)].filter(([code]) => !NOT_CODE.test(code)).length > 1) && tripDates(line).length > 0;
const tripIn = (text, wrote) => {
  if (PLAN_WORD.test(text) || SETS_SAID.test(text)) return null;
  const flight = TRIP_WORD.test(text) || flightLine(text), been = BEEN_WORD.test(text) || /(?<!\p{L})(?:flew|flög)(?!\p{L})/iu.test(text);
  const days = tripDates(text, wrote, been), found = placesIn(text, flight, !flight && !days.length);
  /* "yesterday", "last week": near enough to say when; "last summer" is not */
  const ago = days.length ? 0 : /(?<!\p{L})(?:yesterday|igår|i går)(?!\p{L})/iu.test(text) ? 1 : /(?<!\p{L})(?:last|förra) (?:week|veckan)(?!\p{L})/iu.test(text) ? 7 : 0;
  if (!days.length && !ago && /(?<!\p{L})(?:last|förra|ago|sedan|once|years?|when i|när jag)(?!\p{L})/iu.test(text)) return null;
  if (!found.length || (!days.length && !been && !flight)) return null;
  const first = days[0]?.iso || addDays(isoDate(new Date(wrote)), -ago), last = days.at(-1)?.iso || first, times = [...text.matchAll(/(?<![\d:.])([01]?\d|2[0-3])[:.]([0-5]\d)(?![\d.:])/g)].map((hit) => `${pad(hit[1])}:${hit[2]}`);
  let stops = found.map(({ place }) => place);
  if (!flight) { stops = stops.filter((place) => !isHome(place)); return stops.length ? { from: first, to: last < first ? first : last, legs: [], stops: stops.slice(0, 6).map(placeKept) } : null; }
  /* "to Rome from Stockholm", "to Rome": the start is the place after "from", or home */
  const at = found.findIndex(({ index }) => /(?:^|\s)(?:from|från)\s*$/i.test(text.slice(0, index)));
  if (at > 0) stops = [stops[at], ...stops.filter((_, index) => index !== at)];
  const leads = /(?:^|\s)(?:to|till)\s*$/i.test(text.slice(0, found[0].index));
  if (stops.length === 1 && at === 0 && !isHome(stops[0])) stops = [stops[0], EARTH_PLACE];
  else if (stops.length === 1 || (leads && at < 0)) { if (isHome(stops[0]) && stops.length === 1) return null; stops = [EARTH_PLACE, ...stops]; }
  const way = stops.filter((place, index) => !index || !samePlace(place, stops[index - 1])).slice(0, 8).map((place) => (place === EARTH_PLACE ? { name: place.name, lat: place.lat, lon: place.lon, land: world.lands.get('SE') || '' } : placeKept(place)));
  if (way.length < 2) return null;
  const legs = way.slice(1).map((place, index) => ({ a: way[index], b: place, iso: first, ...(!index && times[0] ? { time: times[0] } : {}) }));
  if (last > first && !samePlace(way[0], way.at(-1)) && (HOME_AGAIN.test(text) || way.length === 2)) legs.push({ a: way.at(-1), b: way[0], iso: last, ...(times[1] ? { time: times[1] } : {}) });
  return { from: first, to: last, legs, stops: way.filter((place) => !isHome(place)) };
};

// ----- Every trip -----
// What a note says about places is kept on the note with the words it was read from, so it is there from the first frame.
const TRIP_MAYBE = /\p{Lu}\p{L}{2,}/u;
const noteTripWords = (note) => `${note.text}${(note.lines || []).map((line) => `\n${line.text}`).join('')}`;
let tripsBusy = false;
const tripNoOf = (words) => `2:${words.length}`; /* read, and no place in it; a new number when more can be read */
/* a place the words name without you being there ("the restaurant in Rome"): what the note is about */
const namedIn = (text) => { const found = SETS_SAID.test(text) ? null : placesIn(text, false, true)[0]?.place; return found ? placeKept(isHome(found) ? { ...EARTH_PLACE, land: 'SE' } : found) : null; };
const tripsRead = () => {
  if (tripsBusy || !earthOn() || !notesOn() || view.sandbox) return;
  const waiting = notes.filter((note) => (note.trip ? note.trip.said !== noteTripWords(note) : note.tripNo !== tripNoOf(noteTripWords(note)) && TRIP_MAYBE.test(noteTripWords(note))));
  if (!waiting.length) return;
  tripsBusy = true;
  worldLoad().then(async () => {
    if (!world) { tripsBusy = false; return; }
    const from = NOTES_KEY();
    let changed = false, since = performance.now();
    for (const note of waiting) {
      /* a few at a time, so a long list never holds up a tap */
      if (performance.now() - since > 5) { await new Promise((done) => setTimeout(done, 16)); since = performance.now(); }
      const said = noteTripWords(note), trip = tripIn(said, note.at), named = trip ? null : namedIn(said);
      if (trip || named) { note.trip = { said, ...(trip || { named }) }; delete note.tripNo; changed = true; } else { if (note.trip) changed = true; delete note.trip; note.tripNo = tripNoOf(said); }
    }
    tripsBusy = false;
    if (from !== NOTES_KEY()) return;
    saveNotes();
    if (!changed) return;
    if (earth) { earthTrips(); earth.day = ''; earth.said = false; } else if (!editing()) render();
  });
};
// Towns noted by the location switch: { iso, name, land, lat, lon }, one row a town and day.
const SPOTS_KEY = () => `exodia.spots.${syncState?.profile || 'new'}`;
let spotsWere = { key: '', list: [] }, spotsStamp = 0;
const spotsSave = () => { try { localStorage.setItem(SPOTS_KEY(), JSON.stringify(spotsKept())); } catch { /* this visit only */ } };
const spotsKept = () => {
  if (spotsWere.key !== SPOTS_KEY()) { let list = []; try { list = JSON.parse(localStorage.getItem(SPOTS_KEY()) || '[]'); } catch { list = []; } spotsWere = { key: SPOTS_KEY(), list: Array.isArray(list) ? list : [] }; }
  return spotsWere.list;
};
let tripsWere = { key: '', list: [], days: new Map(), homes: [], about: [] };
const allTrips = () => {
  if (!earthOn() || state.demo) return tripsWere.none ||= { list: [], days: new Map(), homes: [], about: [] };
  if (notesOn()) openNotes();
  const key = `${notesStamp}|${spotsStamp}|${view.unlocked}|${SPOTS_KEY()}|${notesOn()}`;
  if (tripsWere.key === key) return tripsWere;
  const list = [], days = new Map();
  if (notesOn()) for (const note of seenNotes()) if (note.trip?.stops?.length) list.push({ id: note.id, note, from: note.trip.from, to: note.trip.to, legs: note.trip.legs || [], stops: note.trip.stops });
  /* where notes were written, a day and town at a time: away from home they are places you have been */
  const homes = [], about = [];
  if (notesOn()) for (const note of seenNotes()) {
    const spot = hereOf(note), iso = spot && hereDay(note, spot), into = spot && (isHome(spot) ? homes : note.trip?.named || spot.by === 'you' ? about : list), id = spot && hereId(note, spot);
    if (!spot) continue;
    let day = into.find((trip) => trip.id === id);
    if (!day) into.push(day = { id, from: iso, to: iso, legs: [], stops: [spot], here: [] });
    day.here.push(note);
  }
  /* a place a note is about is on the Earth, but no day you were away */
  homes.sort((one, two) => (one.from < two.from ? 1 : -1));
  for (const spot of spotsKept()) if (!isHome(spot) && !list.some((trip) => spot.iso >= trip.from && spot.iso <= trip.to && trip.stops.some((stop) => samePlace(stop, spot)))) list.push({ id: `spot-${spot.iso}-${spot.name}`, from: spot.iso, to: spot.iso, legs: [], stops: [spot] });
  list.sort((one, two) => (one.from < two.from ? 1 : one.from > two.from ? -1 : 0));
  for (const trip of list) for (let day = trip.from, left = 120; day <= trip.to && left; day = addDays(day, 1), left -= 1) { if (!days.has(day)) days.set(day, []); days.get(day).push(trip); }
  for (const trips of days.values()) trips.sort((one, two) => Boolean(two.legs.length) - Boolean(one.legs.length)); /* flights first */
  tripsWere = { key, list, days, homes, about };
  return tripsWere;
};
const tripsOn = (iso) => allTrips().days.get(iso) || [];
const tripName = (trip) => (trip.legs.length ? [trip.legs[0].a, ...trip.legs.filter((leg) => !samePlace(leg.b, trip.legs[0].a)).map((leg) => leg.b)].map((place) => place.name).join(' to ') : trip.stops.map((place) => place.name).join(', '));
const tripWhen = ({ from, to }) => { const say = (iso, year) => `${Number(iso.slice(8))} ${CAL_MONTHS[Number(iso.slice(5, 7)) - 1]}${year ? ` ${iso.slice(0, 4)}` : ''}`; return from === to ? say(from, true) : `${say(from, from.slice(0, 4) !== to.slice(0, 4))} to ${say(to, true)}`; };

// ----- The small Earth -----
const EARTH_ICON = '<svg class="earthIcon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.5 2.4 3.7 5.3 3.7 8.6s-1.2 6.2-3.7 8.6c-2.5-2.4-3.7-5.3-3.7-8.6s1.2-6.2 3.7-8.6z"/></svg>';
const earthSpot = (label, { iso = '', trip = '', words = '', kind = '' } = {}) => (earthOn() ? `<button class="earthSpot${kind ? ` ${kind}` : ''}" data-earth="${iso}"${trip ? ` data-trip="${trip}"` : ''} aria-label="${esc(label)}">${EARTH_ICON}${words ? `<span>${esc(words)}</span>` : ''}</button>` : '');
const tripSpot = (trip, words = '') => earthSpot(`${tripName(trip)} on the Earth`, { iso: trip.from, trip: trip.id, words });
// Three strengths: a flight in clay with the word Map, a place the note names in grey with it, where you wrote it the icon alone.
const noteSpot = (note) => { const trip = note.trip && earthOn() && allTrips().list.find((one) => one.id === note.id); return trip ? earthSpot(`${tripName(trip)} on the Earth`, { iso: trip.from, trip: trip.id, words: 'Map', kind: trip.legs.length ? '' : 'soft' }) : ''; };
const placeSpot = (note) => noteSpot(note) || hereSpot(note, whereOfNote(note)?.by === 'phone' ? '' : 'Map');
const daySpots = (iso) => { const trips = earthOn() ? tripsOn(iso) : []; return trips.length ? `<div class="daySpots">${trips.slice(0, 3).map((trip) => tripSpot(trip, tripName(trip))).join('')}</div>` : ''; };

// ----- Many flights at once -----
const flightList = (text) => { const lines = text.split('\n').map((line) => line.trim()).filter(Boolean), flights = lines.filter(flightLine); return flights.length > 1 && flights.length >= lines.length - 1 ? flights : null; };
const takeFlights = (text) => {
  const flights = earthOn() && notesOn() && flightList(text);
  if (!flights) return false;
  openNotes();
  const have = new Set(notes.map((note) => fold(note.said || note.text)));
  let added = 0;
  view.meeting = null; view.noteAdd = null;
  for (const line of flights) { const words = line.replace(/[\t;]+/g, ' ').replace(/\s+/g, ' ').trim(); if (have.has(fold(words))) continue; have.add(fold(words)); const note = addNote(words, { forced: 'finds', onDay: false }); if (fold(note.text) !== fold(words)) note.said = words; added += 1; }
  saveNotes();
  view.status = added ? `${added} ${added === 1 ? 'flight is' : 'flights are'} on your Earth` : 'Those flights are already here';
  tripsRead();
  return true;
};

// ----- Where you are -----
// The phone asks the first time you write a note; no is kept, and Settings turns it on or off. Each note keeps the point it
// was written at (note.spot: the town, lat, lon, m how sure in metres, the address; Marcus, 22 Dec). It is saved with the note: in the database for an open one, on the
// device alone for a locked one. Only the note's owner sees it, and no AI is sent it.
const PLACES_KEY = 'exodia.where';
const placesOn = () => { try { return localStorage.getItem(PLACES_KEY) !== '0'; } catch { return false; } };
const placesKeep = (on) => { try { localStorage.setItem(PLACES_KEY, on ? '1' : '0'); } catch { /* this visit only */ } };
const placesRow = () => (earthOn() && navigator.geolocation ? `<p class="section">Places</p><div class="fxSettings setToggles"><button class="fxSet" role="switch" aria-checked="${placesOn()}" data-places><span class="fxSetText"><b>Remember where you are</b><small>${view.placesSaid || 'Keeps the place and address of every note, and where you train or open Exodia, on your map. For you only.'}</small></span><i class="fxSwitch" aria-hidden="true"></i></button></div>` : '');
const PLACES_NO = 'Your phone said no. Allow location for Exodia in the phone’s settings, then turn this on.';
const whereAmI = (found) => {
  if (!earthOn() || !placesOn() || view.sandbox || state.demo || !navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(({ coords }) => worldLoad().then(() => {
    if (!world) return;
    const here = { lat: coords.latitude, lon: coords.longitude };
    let town = null, near = 60;
    for (const one of world.towns) { const apart = earthApart(here, one); if (apart < near) { near = apart; town = one; } }
    /* a phone that only tells the area gives the town, not a point */
    const sure = Math.max(1, Math.round(coords.accuracy || 1)), point = sure <= 400 ? { lat: Number(here.lat.toFixed(5)), lon: Number(here.lon.toFixed(5)), m: sure } : {};
    if (town) found({ ...placeKept(isHome(town) ? { ...EARTH_PLACE, land: 'SE' } : town), ...point });
  }), (error) => { if (error.code === 1) { placesKeep(false); view.placesSaid = PLACES_NO; } }, { enableHighAccuracy: true, maximumAge: 60000, timeout: 20000 });
};
// A note just written. The place comes a moment later and is saved without a redraw, so nothing moves.
const noteHere = ({ id }) => {
  const from = NOTES_KEY();
  whereAmI((spot) => { const note = from === NOTES_KEY() && notes.find((one) => one.id === id); if (!note || note.spot) return; note.spot = { ...spot, by: 'phone' }; saveNotes(); spotAddress(note.spot).then((got) => { if (got && from === NOTES_KEY()) saveNotes(); }); });
};
// Where a note belongs when its words hold no trip: the part of Stockholm it names, else where it was written.
const SHOP_TAGS = /^(biltema|ikea|clas ohlson|systembolaget|ica|coop|elgiganten)$/;
const noteNames = (note) => note.tags?.find((tag) => tag.kind === 'spot' && !SHOP_TAGS.test(tag.id));
const hereOf = (note) => { const named = noteNames(note); return note.trip?.stops?.length ? null : note.spot?.by === 'you' ? note.spot : note.trip?.named ? note.trip.named : named ? { ...EARTH_PLACE, name: named.name } : note.spot || null; };
// Where a note belongs and who said so: you in its words or by hand, your phone, or Exodia when it filled the word in.
const whereOfNote = (note) => { const spot = note.trip?.stops?.[0] || hereOf(note), filled = Object.keys(note.filled || {}); return spot ? { spot, by: filled.some((word) => placeKey(word) === placeKey(spot.name)) ? 'exodia' : spot === note.spot ? spot.by || 'phone' : 'you' } : null; };
const noteSetPlace = async (note, name) => { await worldLoad(); const place = world?.names.get(placeKey(name)); if (!place) return false; note.spot = { ...placeKept(isHome(place) ? { ...EARTH_PLACE, land: 'SE' } : place), by: 'you' }; saveNotes(); return true; };
const hereDay = (note, spot) => (spot === note.spot && spot.by !== 'you' ? isoOf(note.at) : noteOn(note).iso); /* where your phone was: the day you wrote. A place you named: the day of the note */
const hereId = (note, spot) => `here-${hereDay(note, spot)}-${spot.name}`;
const hereSpot = (note, words = null) => { const spot = earthOn() && hereOf(note); return spot ? earthSpot(`${spotSays(spot)} on the map`, { iso: hereDay(note, spot), trip: spotExact(spot) ? weekId(isoOf(note.at), note.id) : hereId(note, spot), words: words ?? spotSays(spot), kind: words === null ? '' : 'soft' }) : ''; };
// Where you log, and where you open Exodia when the phone already lets it (it never asks then): kept on this device alone.
// Still in the same place: the one row gets a later time instead of a new one.
let spotAt = 0;
const spotNow = (logged = true) => {
  if (Date.now() - spotAt < (logged ? 120000 : 600000)) return;
  spotAt = Date.now();
  whereAmI((spot) => {
    const list = spotsKept(), iso = todayIso(), at = Date.now(), last = list.at(-1);
    if (last?.iso === iso && (spot.m && last.m ? earthApart(last, spot) < 0.08 : last.name === spot.name)) { last.until = at; if (logged) last.logged = 1; }
    else list.push({ iso, at, ...(logged ? { logged: 1 } : {}), ...spot });
    if (list.length > 1500) list.splice(0, list.length - 1500);
    spotsStamp += 1; spotsSave();
  });
};
const spotOpen = () => { if (document.hidden || !earthOn() || !placesOn()) return; navigator.permissions?.query({ name: 'geolocation' }).then((may) => { if (may.state === 'granted') spotNow(false); }).catch(() => {}); };
document.addEventListener('visibilitychange', () => setTimeout(spotOpen, 4000));
setTimeout(spotOpen, 6000);
document.addEventListener('click', (event) => {
  if (!event.target.closest?.('[data-places]')) return;
  event.preventDefault(); event.stopImmediatePropagation();
  view.placesSaid = '';
  placesKeep(!placesOn()); render();
  if (placesOn()) navigator.geolocation.getCurrentPosition(() => {}, (error) => { if (error.code === 1) { view.placesSaid = PLACES_NO; placesKeep(false); render(); } }, { maximumAge: 600000, timeout: 20000 });
}, true);

// ----- Notes Claude put on your user because you asked (Marcus only) -----
// A list, read as a pasted one is. Fetched once a while after the start and added once a device, when nothing you look at
// moves: not while you write, not in the brain. A note you already have is not added again; one named
// in `again` (it came with an earlier list) is replaced. Take a note away and it stays away.
const LETTERS_KEY = () => `exodia.letters.${syncState?.profile || 'new'}`;
let letters = [];
const lettersPut = () => {
  if (!letters.length || view.brain || veilBusy || earth || view.draft || view.meeting || view.noteAdd || view.noteFiles?.length || editing()) return;
  const taken = letters, key = LETTERS_KEY(), headers = { 'x-exodia-key': syncState.profile };
  letters = [];
  if (key !== taken.key) return;
  openNotes();
  const had = JSON.parse(localStorage.getItem(key) || '[]');
  for (const { id, text, again = {}, filled = [], lines = {}, files = {} } of taken) {
    /* again: notes that came earlier and come better now. One you changed or took away is yours: then nothing comes */
    const earlier = Object.keys(again), here = notes.filter((one) => earlier.includes(one.id));
    if (here.some((one) => one.text !== again[one.id]) || (!here.length && earlier.some((one) => noteKnown(one) || had.some((letter) => one.startsWith(`letter-${letter}`))))) continue;
    for (const note of here) notes.splice(notes.indexOf(note), 1);
    listNotes(text, `letter-${id}`);
    /* what stands under a note, and its pictures: they are already at Cloudflare */
    for (const note of notes) { const at = note.id.startsWith(`letter-${id}-`) && note.id.split('-').at(-1); if (at && lines[at]) note.lines = lines[at].map((line, index) => ({ at: note.at + index + 1, text: line })); if (at && files[at]) note.files = files[at]; }
    /* the words Exodia filled in, marked so you see them and can change them */
    for (const note of notes) if (note.id.startsWith(`letter-${id}-`)) for (const word of filled) if (note.text.includes(word)) (note.filled ||= {})[word] = 'exodia';
  }
  saveNotes();
  view.noteFresh = null;
  if (notes.length && !localStorage.getItem(NOTES_KEY())?.includes(notes[0].id)) return; /* no room on the device: next time */
  localStorage.setItem(key, JSON.stringify([...had, ...taken.map((one) => one.id)]));
  for (const { id } of taken) fetch(`/api/letter?got=${id}`, { headers }).catch(() => {});
  render();
};
const lettersRead = async () => {
  if (!view.isAdmin || !earthOn() || !notesOn() || view.sandbox || !syncState?.profile) return;
  const key = LETTERS_KEY();
  try {
    const all = (await (await fetch('/api/letter', { headers: { 'x-exodia-key': syncState.profile } })).json()).letters, got = all || [], had = JSON.parse(localStorage.getItem(key) || '[]');
    letters = Object.assign(got.filter((one) => one.text && !had.includes(one.id)), { key });
    /* what counts as lifted without being logged (02-history): never a note. With its letter gone it stops counting */
    const tons = got.find((one) => one.tons);
    if (Array.isArray(all) && tonsKeep(tons?.tons || null)) { renderSoon(); if (tons) fetch(`/api/letter?got=${tons.id}`, { headers: { 'x-exodia-key': syncState.profile } }).catch(() => {}); }
  } catch { return; /* offline: next time Exodia opens */ }
  if (!letters.length) return;
  lettersPut();
  const wait = setInterval(() => { lettersPut(); if (!letters.length) clearInterval(wait); }, 5000);
};
addEventListener('hashchange', () => lettersPut(), true); /* on your way to the notes: in before the page is drawn */
setTimeout(lettersRead, 3000);
