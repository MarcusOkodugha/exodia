'use strict';
// What you lifted in a year, as something that weighs it (Marcus, 29 Dec: "show the vehicle size that you lifted that year. So maybe somebody
// lifted a car, somebody lifted a tank, somebody lifted a boat … Somebody lifted a house, maybe"), in the Wrap after the pile of plates: it
// starts close on you and goes back until all of it stands beside you, both true to scale, on the pile's own stage (48-plates.js).
//
// Every weight and size is a real one, and it is always one you lifted all of: the heaviest that fits in your year. From several of the same
// on, as many are drawn as the words say. kg: Volvo 240 1,288; a 12 m Volvo 7900 bus with everyone in it 19,500 (its highest permitted);
// Hallberg-Rassy 40 10,024; Boeing 737-800 empty 41,413, 747-400 empty 183,523 and at take-off 396,893; Airbus A380 empty 277,000 and at
// take-off 560,000; Stridsvagn 122 62,500; SJ Rc4 78,000; the ship Vasa 1,210,000; HMS Gotland on the surface 1,494,000 (makers' data sheets,
// Wikipedia, aerospaceweb). A house of two floors and 115 m² with its foundation: about 150,000 (275 pounds a square foot, Seattle Times).
/* wide, high: metres. x is the way it goes: its front is to the right, where you stand */
const thingWheel = (ink, colours, x, r, hub = 0.58) => {
  ink.beginPath(); ink.arc(x, r, r, 0, 7); ink.fillStyle = colours.houseRoof; ink.fill(); const steel = ink.createLinearGradient(x, r * 2, x, 0); steel.addColorStop(0, colours.thingWhite); steel.addColorStop(1, colours.thingSteel);
  ink.beginPath(); ink.arc(x, r, r * hub, 0, 7); ink.fillStyle = steel; ink.fill(); ink.beginPath(); ink.arc(x, r, r * hub * 0.34, 0, 7); ink.fillStyle = colours.houseRoof; ink.fill();
};
const shapeOf = (points) => { const path = new Path2D(); for (const [at, one] of points.entries()) { if (!at) path.moveTo(...one); else if (one.length === 2) path.lineTo(...one); else if (one.length === 4) path.quadraticCurveTo(...one); else path.bezierCurveTo(...one); } path.closePath(); return path; };
const thingLine = (ink, points, colour, width) => { ink.beginPath(); points.forEach((one, at) => (at ? ink.lineTo(...one) : ink.moveTo(...one))); ink.strokeStyle = colour; ink.lineWidth = width; ink.lineCap = 'round'; ink.lineJoin = 'round'; ink.stroke(); };
/* the light its lamps throw ahead */
const thingBeam = (ink, colours, x, y, far, on) => { if (!on) return; const beam = ink.createRadialGradient(x, y, 0, x, y, far); beam.addColorStop(0, `rgb(${plateRgb(colours.levelElite)} / ${0.55 * on})`); beam.addColorStop(0.2, `rgb(${plateRgb(colours.levelElite)} / ${0.16 * on})`); beam.addColorStop(1, `rgb(${plateRgb(colours.levelElite)} / 0)`); ink.fillStyle = beam; ink.beginPath(); ink.moveTo(x, y); ink.arc(x, y, far, -0.42, 0.24); ink.closePath(); ink.fill(); const spot = ink.createRadialGradient(x, y, 0, x, y, far * 0.2); spot.addColorStop(0, `rgb(${plateRgb(colours.levelElite)} / ${0.7 * on})`); spot.addColorStop(1, `rgb(${plateRgb(colours.levelElite)} / 0)`); ink.fillStyle = spot; ink.fillRect(x - far * 0.2, y - far * 0.2, far * 0.4, far * 0.4); };
const drawCar = (ink, colours, pen, on) => {
  const body = shapeOf([[-2.36, 0.36], [-2.4, 0.62], [-2.36, 0.93, -2.28, 0.95], [-1.68, 0.98], [-1.2, 1.38, -1.12, 1.43, -0.98, 1.44], [0.1, 1.44], [0.26, 1.44, 0.34, 1.37], [0.92, 0.95], [2.26, 0.88], [2.38, 0.86, 2.39, 0.7], [2.39, 0.36]]);
  litShape(ink, body, colours.thingRed, [0.3, 1.44], pen, { light: 0.26, dark: 0.5 });
  const glass = [[[-1.5, 0.99], [-1.08, 1.36], [-0.5, 1.36], [-0.5, 0.99]], [[-0.4, 0.99], [-0.4, 1.36], [0.12, 1.36], [0.66, 0.99]]]; for (const one of glass) { const pane = shapeOf(one), warm = ink.createLinearGradient(0, 1.36, 0, 0.99); warm.addColorStop(0, colours.houseRoof); warm.addColorStop(1, `rgb(${plateRgb(colours.levelElite)} / ${0.18 + 0.4 * on})`); ink.fillStyle = colours.houseRoof; ink.fill(pane); ink.fillStyle = warm; ink.fill(pane); }
  thingLine(ink, [[-2.36, 0.72], [2.38, 0.68]], 'rgb(0 0 0 / 0.35)', pen(0.018, 0.5)); for (const x of [-0.45, 0.74, -1.3]) thingLine(ink, [[x, 0.95], [x, 0.4]], 'rgb(0 0 0 / 0.35)', pen(0.014, 0.4)); for (const x of [-0.72, 0.42]) { ink.fillStyle = colours.plateSteel; ink.fillRect(x, 0.8, 0.16, 0.03); }
  for (const x of [-1.42, 1.23]) { ink.beginPath(); ink.arc(x, 0.33, 0.4, 0, Math.PI); ink.fillStyle = colours.room; ink.fill(); }
  for (const [x, w] of [[-2.46, 0.26], [2.2, 0.28]]) { const bar = shapeOf([[x, 0.4], [x, 0.56], [x + w, 0.56], [x + w, 0.4]]); litShape(ink, bar, colours.thingSteel, [0.4, 0.56], pen); }
  thingWheel(ink, colours, -1.42, 0.31); thingWheel(ink, colours, 1.23, 0.31); ink.fillStyle = colours.levelElite; ink.fillRect(2.26, 0.66, 0.12, 0.15); thingBeam(ink, colours, 2.38, 0.73, 1.8, on);
};
const drawBoat = (ink, colours, pen, on) => {
  /* on its cradle on land, its keel on the ground; the sails up */
  for (const x of [-2.6, 1.6]) thingLine(ink, [[x - 0.7, 0], [x, 1.7], [x + 0.7, 0]], colours.thingSteel, pen(0.1));
  const keel = shapeOf([[-1.5, 1.5], [-1.3, 0], [1.5, 0], [1.9, 1.5]]), hull = shapeOf([[-5.9, 3.2], [-5.5, 2.1, -3.2, 1.5], [0, 1.1, 3, 1.55], [5, 2, 6.2, 3.45], [0, 3.05, -5.9, 3.2]]), rudder = shapeOf([[-4.9, 2.1], [-4.7, 0.5], [-4.1, 0.5], [-4, 1.75]]);
  litShape(ink, rudder, colours.thingSteel, [0.4, 2], pen); litShape(ink, keel, colours.thingSteel, [0, 1.6], pen); litShape(ink, hull, colours.thingWhite, [1.2, 3.4], pen, { light: 0.2, dark: 0.55 });
  ink.save(); ink.clip(hull); ink.fillStyle = colours.houseWood; ink.fillRect(-6.5, 0, 13, 2.02); const shade = ink.createLinearGradient(0, 2, 0, 1.1); shade.addColorStop(0, 'rgb(0 0 0 / 0)'); shade.addColorStop(1, 'rgb(0 0 0 / 0.5)'); ink.fillStyle = shade; ink.fillRect(-6.5, 0, 13, 2.02); ink.fillStyle = colours.plate; ink.fillRect(-6.5, 2.78, 13, 0.12); ink.restore();
  const cabin = shapeOf([[-2.9, 3.14], [-2.7, 3.7], [1.3, 3.66], [2.2, 3.18]]); litShape(ink, cabin, colours.thingWhite, [3.1, 3.7], pen); for (const x of [-2.2, -1.3, -0.4, 0.5]) litPane(ink, colours, x, 3.34, 0.6, 0.18, on, 0.5);
  const main = shapeOf([[0.55, 4.5], [0.5, 18.2], [-2.6, 11, -4.9, 4.45]]), jib = shapeOf([[6, 3.6], [0.85, 17.2], [2.3, 9, 0.4, 4.2]]); for (const sail of [main, jib]) { ink.globalAlpha *= 0.94; litShape(ink, sail, colours.thingWhite, [3.6, 18], pen, { light: 0.24, dark: 0.36, edge: 0.2 }); }
  for (const y of [7, 9.6, 12.2, 14.8]) { const w = (18.2 - y) / 13.7; thingLine(ink, [[0.5, y], [0.5 - 4.6 * w, y - 0.5]], 'rgb(0 0 0 / 0.12)', pen(0.03, 0.4)); }
  thingLine(ink, [[0.65, 3.6], [0.65, 18.9]], colours.plateSteel, pen(0.15)); thingLine(ink, [[0.6, 4.35], [-5, 4.3]], colours.plateSteel, pen(0.13)); thingLine(ink, [[0.65, 18.7], [-5.8, 3.25]], 'rgb(255 255 255 / 0.25)', pen(0.02, 0.5));
};
const drawBus = (ink, colours, pen, on) => {
  const body = shapeOf([[-6.06, 0.34], [-6.06, 2.9], [-6.06, 3.24, -5.7, 3.26], [5.5, 3.28], [5.92, 3.26, 5.98, 2.9], [6.07, 1.2], [6.07, 0.34]]); litShape(ink, body, colours.thingRed, [0.3, 3.28], pen, { light: 0.22, dark: 0.5 });
  for (let x = -5.8; x < 4.4; x += 1.46) litPane(ink, colours, x, 1.35, 1.38, 1.2, on, 1); const front = shapeOf([[4.52, 0.75], [4.52, 2.78], [5.84, 2.78], [5.96, 1.1], [5.96, 0.75]]); ink.fillStyle = colours.houseRoof; ink.fill(front); ink.fillStyle = `rgb(${plateRgb(colours.levelElite)} / ${0.14 + 0.36 * on})`; ink.fill(front);
  for (const x of [-0.9, 4.0 - 0.94]) { ink.fillStyle = colours.houseRoof; ink.fillRect(x, 0.42, 1.3, 2.16); litPane(ink, colours, x + 0.05, 0.52, 0.56, 2, on, 0.6); litPane(ink, colours, x + 0.68, 0.52, 0.56, 2, on, 0.6); }
  /* people in it */
  ink.fillStyle = colours.houseRoof; for (const x of [-5.3, -4.5, -3.7, -2.9, -2.1, 0.9, 1.7, 2.5]) { ink.beginPath(); ink.arc(x, 1.92, 0.14, 0, 7); ink.fill(); ink.beginPath(); ink.ellipse(x, 1.45, 0.24, 0.34, 0, 0, 7); ink.fill(); }
  ink.fillStyle = colours.thingWhite; ink.fillRect(-6.05, 1.16, 12.1, 0.05); for (const x of [-3.3, 3.0 - 0.05 + 2.1]) { ink.beginPath(); ink.arc(x, 0.44, 0.58, 0, Math.PI); ink.fillStyle = colours.room; ink.fill(); thingWheel(ink, colours, x, 0.48); }
  ink.fillStyle = colours.levelElite; ink.fillRect(5.9, 0.66, 0.16, 0.2); thingBeam(ink, colours, 6.05, 0.76, 3.2, on);
};
const drawTank = (ink, colours, pen, on) => {
  const green = colours.thingOlive, track = shapeOf([[-5, 0.78], [-4.95, 0.98, -4.6, 1.06], [2, 1.06], [2.62, 1.02, 2.66, 0.72], [2.6, 0.5, 2.1, 0.1], [1.9, 0, 1.6, 0], [-3.9, 0], [-4.3, 0, -4.5, 0.15], [-4.95, 0.5, -5, 0.78]]);
  ink.fillStyle = colours.houseRoof; ink.fill(track); ink.strokeStyle = colours.thingSteel; ink.lineWidth = pen(0.09, 1); ink.setLineDash([0.13, 0.07]); ink.stroke(track); ink.setLineDash([]);
  for (let at = 0; at < 7; at += 1) { ink.save(); ink.translate(0, 0.07); thingWheel(ink, colours, -3.85 + at * 0.91, 0.35, 0.8); ink.restore(); }
  const hull = shapeOf([[-5.05, 0.74], [-5.08, 1.62], [-4.8, 1.78], [1.2, 1.78], [2.72, 1.34], [2.76, 1.08], [2.3, 0.8]]); litShape(ink, hull, green, [0.72, 1.78], pen, { light: 0.2, dark: 0.6 });
  for (let x = -4.6; x < 2; x += 1.08) thingLine(ink, [[x, 1.58], [x, 0.82]], 'rgb(0 0 0 / 0.32)', pen(0.03, 0.5)); thingLine(ink, [[-5.05, 1.6], [1.8, 1.6]], 'rgb(0 0 0 / 0.35)', pen(0.03, 0.5));
  const gun = shapeOf([[1.1, 2.08], [1.1, 2.3], [4.97, 2.31], [4.97, 2.13]]), sleeve = shapeOf([[2.7, 2.04], [2.7, 2.36], [3.3, 2.36], [3.3, 2.04]]); litShape(ink, gun, green, [2.05, 2.34], pen, { dark: 0.6 }); litShape(ink, sleeve, green, [2, 2.4], pen, { dark: 0.6 });
  const tower = shapeOf([[-3.95, 1.82], [-4.1, 2.4], [-3.7, 2.66], [-0.2, 2.68], [1.75, 2.2], [0.5, 1.82]]); litShape(ink, tower, green, [1.8, 2.68], pen, { light: 0.26, dark: 0.55 }); thingLine(ink, [[-0.25, 2.66], [-0.75, 1.84]], 'rgb(0 0 0 / 0.35)', pen(0.03, 0.5)); thingLine(ink, [[-2.6, 2.66], [-2.6, 1.84]], 'rgb(0 0 0 / 0.28)', pen(0.03, 0.5));
  const top = shapeOf([[-1.75, 2.66], [-1.7, 2.98], [-0.95, 3], [-0.85, 2.66]]); litShape(ink, top, green, [2.6, 3], pen); litPane(ink, colours, -1.24, 2.76, 0.3, 0.13, on, 0.4); thingLine(ink, [[-3.4, 2.64], [-3.62, 4.6]], colours.thingSteel, pen(0.025, 0.8)); thingBeam(ink, colours, 2.62, 1.38, 2.4, on);
};
const drawLoco = (ink, colours, pen, on) => {
  const rail = shapeOf([[-9.2, 0], [-9.2, 0.16], [9.2, 0.16], [9.2, 0]]); litShape(ink, rail, colours.thingSteel, [0, 0.16], pen);
  ink.save(); ink.translate(0, 0.14); for (const mid of [-3.85, 3.85]) { for (const x of [-1.35, 1.35]) thingWheel(ink, colours, mid + x, 0.65, 0.76); const frame = shapeOf([[mid - 2.3, 0.62], [mid - 2.1, 0.95], [mid + 2.1, 0.95], [mid + 2.3, 0.62], [mid + 1, 0.5], [mid - 1, 0.5]]); litShape(ink, frame, colours.thingSteel, [0.45, 0.95], pen, { dark: 0.6 }); } ink.restore();
  const body = shapeOf([[-7.45, 1.05], [-7.7, 1.9], [-7.3, 3.4], [-7.05, 3.7, -6.6, 3.72], [6.6, 3.72], [7.05, 3.7, 7.3, 3.4], [7.7, 1.9], [7.45, 1.05]]); litShape(ink, body, colours.thingOrange, [1.05, 3.72], pen, { light: 0.24, dark: 0.5 });
  ink.save(); ink.clip(body); ink.fillStyle = colours.thingWhite; ink.fillRect(-8, 2.06, 16, 0.2); ink.fillStyle = 'rgb(0 0 0 / 0.42)'; ink.fillRect(-8, 1, 16, 0.42); ink.restore();
  for (const side of [-1, 1]) { const front = shapeOf([[side * 6.75, 2.5], [side * 6.85, 3.3], [side * 7.32, 3.3], [side * 7.54, 2.5]]); ink.fillStyle = colours.houseRoof; ink.fill(front); ink.fillStyle = `rgb(${plateRgb(colours.levelElite)} / ${0.14 + 0.6 * on})`; ink.fill(front); litPane(ink, colours, side > 0 ? 5.75 : -6.45, 2.5, 0.7, 0.8, on, 0.9); thingLine(ink, [[side * 5.5, 1.2], [side * 5.5, 3.5]], 'rgb(0 0 0 / 0.3)', pen(0.03, 0.5)); }
  for (let x = -4.6; x < 4.2; x += 1.56) { ink.fillStyle = 'rgb(0 0 0 / 0.4)'; ink.fillRect(x, 2.5, 1.2, 0.74); for (let y = 2.56; y < 3.2; y += 0.12) thingLine(ink, [[x + 0.06, y], [x + 1.14, y]], 'rgb(255 255 255 / 0.16)', pen(0.03, 0.4)); }
  const roof = shapeOf([[-4.4, 3.72], [-4.2, 3.98], [4.2, 3.98], [4.4, 3.72]]); litShape(ink, roof, colours.thingSteel, [3.7, 3.98], pen); thingLine(ink, [[4, 3.98], [5.2, 4.35], [4.3, 4.85]], colours.plateSteel, pen(0.06, 0.9)); thingLine(ink, [[3.6, 4.87], [5, 4.87]], colours.plateSteel, pen(0.07, 0.9)); thingLine(ink, [[-5, 4.08], [-3.4, 4.08]], colours.plateSteel, pen(0.07, 0.9));
  for (const y of [1.66]) { ink.fillStyle = colours.levelElite; ink.fillRect(7.5, y, 0.14, 0.2); thingBeam(ink, colours, 7.62, y + 0.1, 3.6, on); } for (const side of [-1, 1]) { ink.fillStyle = colours.thingSteel; ink.fillRect(side > 0 ? 7.45 : -7.7, 1.16, 0.25, 0.2); }
};
/* a passenger plane from the side: long, tube (how high the body is), low (its belly over the ground), tail (its highest point); hump: a 747; decks: rows of windows */
const planeOf = ({ long, tube, low, tail, hump = 0, decks = 1, engine, engines, stripe }) => (ink, colours, pen, on) => {
  const nose = long / 2, back = -nose, top = low + tube, white = colours.thingWhite, warm = plateRgb(colours.levelElite), gear = tube * 0.15;
  for (const [x, count] of [[nose - tube * 1.25, 1], [-long * 0.045, tube > 5 ? 3 : 1], ...(tube > 5 ? [[-long * 0.015, 1]] : [])]) for (let at = 0; at < count; at += 1) { thingLine(ink, [[x - at * gear * 2.2, low + tube * 0.1], [x - at * gear * 2.2, gear]], colours.plateSteel, pen(tube * 0.05)); thingWheel(ink, colours, x - at * gear * 2.2, gear, 0.5); }
  /* the fin, then the body before it, then what is nearest to you: the small wing, the wing, the engines */
  const fin = shapeOf([[back + long * 0.2, top - tube * 0.1], [back + long * 0.055, tail], [back + long * 0.005, tail], [back + long * 0.055, top - tube * 0.2]]); litShape(ink, fin, colours[stripe], [top, tail], pen, { light: 0.24, dark: 0.35 });
  const crown = hump ? [[nose - tube * 0.62, low + tube * 0.98, nose - tube * 1.05, top + hump], [nose - long * 0.13, top + hump * 1.1], [nose - long * 0.23, top + hump, nose - long * 0.31, top]] : [[nose - tube * 0.55, low + tube * 0.93, nose - tube * 1.15, top]];
  const body = shapeOf([[nose, low + tube * 0.42], [nose - tube * 0.06, low + tube * 0.62, nose - tube * 0.38, low + tube * 0.78], ...crown, [back + long * 0.16, top], [back + long * 0.02, top - tube * 0.08], [back - tube * 0.02, top - tube * 0.22, back + long * 0.02, top - tube * 0.34], [back + long * 0.18, low + tube * 0.1, back + long * 0.3, low], [nose - tube * 1.3, low], [nose - tube * 0.15, low, nose, low + tube * 0.42]]);
  litShape(ink, body, white, [low, top + hump], pen, { light: 0.24, dark: 0.62, edge: 0.4 });
  ink.save(); ink.clip(body); ink.fillStyle = colours[stripe]; ink.globalAlpha *= 0.85; ink.fillRect(back, low + tube * (decks > 1 ? 0.33 : 0.42), long, tube * 0.05); ink.restore();
  const step = Math.max(0.52, tube * 0.1), row = (y, from, to) => { ink.beginPath(); for (let x = from; x < to; x += step) ink.rect(x, y, step * 0.42, step * 0.62); ink.fillStyle = colours.houseRoof; ink.fill(); ink.fillStyle = `rgb(${warm} / ${0.2 + 0.8 * on})`; ink.fill(); };
  row(low + tube * (decks > 1 ? 0.44 : 0.57), back + long * 0.17, nose - tube * 1.05); if (decks > 1) row(low + tube * 0.71, back + long * 0.19, nose - tube * 1.25); if (hump) row(top + hump * 0.28, nose - long * 0.22, nose - tube * 1.25);
  const eye = hump ? [nose - tube * 0.98, top + hump * 0.4] : [nose - tube * 0.55, low + tube * (decks > 1 ? 0.6 : 0.68)], see = tube * (tube > 5 ? 0.09 : 0.13); const glass = shapeOf([[eye[0] - see * 1.3, eye[1]], [eye[0] - see * 1.2, eye[1] + see], [eye[0] + see * 0.2, eye[1] + see * 0.9], [eye[0] + see * 1.5, eye[1]]]); ink.fillStyle = colours.houseRoof; ink.fill(glass); ink.fillStyle = `rgb(${warm} / ${0.7 * on})`; ink.fill(glass);
  const small = shapeOf([[back + long * 0.11, low + tube * 0.66], [back + long * 0.0, low + tube * 0.84], [back - long * 0.012, low + tube * 0.84], [back + long * 0.045, low + tube * 0.62]]); litShape(ink, small, colours.plateSteel, [low + tube * 0.6, low + tube * 0.84], pen);
  const wing = shapeOf([[long * 0.115, low + tube * 0.2], [long * 0.02, low + tube * 0.34], [-long * 0.13, low + tube * 0.46], [-long * 0.15, low + tube * 0.46], [-long * 0.085, low + tube * 0.17], [long * 0.09, low + tube * 0.1]]); litShape(ink, wing, colours.plateSteel, [low + tube * 0.08, low + tube * 0.46], pen, { light: 0.2, dark: 0.5 });
  for (const at of engines) { const x = at * long, y = low + engine * (tube > 5 ? 0.02 : 0.18), pod = shapeOf([[x + engine * 0.85, y - engine / 2], [x + engine * 0.98, y, x + engine * 0.85, y + engine / 2], [x - engine * 0.35, y + engine * 0.46], [x - engine * 0.95, y + engine * 0.2], [x - engine * 0.95, y - engine * 0.2], [x - engine * 0.35, y - engine * 0.46]]); litShape(ink, pod, white, [y - engine / 2, y + engine / 2], pen, { light: 0.24, dark: 0.66 }); const lip = shapeOf([[x + engine * 0.85, y - engine / 2], [x + engine * 0.98, y, x + engine * 0.85, y + engine / 2], [x + engine * 0.68, y + engine / 2], [x + engine * 0.8, y, x + engine * 0.68, y - engine / 2]]); ink.fillStyle = colours.thingSteel; ink.fill(lip); }
};
const drawVasa = (ink, colours, pen, on) => {
  const oak = colours.thingOak, sail = colours.thingWhite, line = 'rgb(255 255 255 / 0.2)';
  for (const x of [-19, -8, 4, 14]) thingLine(ink, [[x - 1.6, 0], [x, 3.2], [x + 1.6, 0]], colours.thingSteel, pen(0.4));
  /* masts, their yards and sails: fore, main, mizzen */
  const mast = (x, top) => thingLine(ink, [[x, 8], [x, top]], oak, pen(0.62, 1)), cloth = (x, low, high, below, above) => { const one = shapeOf([[x - below, low], [x - above, high], [x + above, high], [x + below + 0.5, low + (high - low) * 0.45, x + below, low], [x, low + (high - low) * 0.17, x - below, low]]); litShape(ink, one, sail, [low, high], pen, { light: 0.2, dark: 0.42, edge: 0.2 }); thingLine(ink, [[x - above - 0.8, high], [x + above + 0.8, high]], oak, pen(0.34, 0.9)); };
  const ropes = (points) => { for (const one of points) thingLine(ink, one, line, pen(0.06, 0.5)); };
  ropes([[[13.5, 46], [33.5, 19]], [[13.5, 37], [30, 17.4]], [[-1.5, 52], [13.5, 37]], [[-18, 38], [-1.5, 24]], [[-18, 38], [-25, 18]], [[-1.5, 52], [-13, 13]], [[-1.5, 52], [9, 12]], [[13.5, 46], [4.5, 12]], [[13.5, 46], [21, 13]]]);
  thingLine(ink, [[20, 12], [34.4, 19.6]], oak, pen(0.6, 1)); mast(13.5, 46.5); mast(-1.5, 52.5); mast(-18, 38.5);
  cloth(13.5, 17.5, 28, 7.2, 6.4); cloth(13.5, 29.4, 39.5, 5.8, 3.4); cloth(-1.5, 17.5, 30, 8.6, 7.4); cloth(-1.5, 31.6, 44, 6.8, 3.8); const late = shapeOf([[-27, 19.5], [-12.2, 34.5], [-14, 25, -13.4, 18.5], [-20, 20.5, -27, 19.5]]); litShape(ink, late, sail, [19, 34], pen, { light: 0.2, dark: 0.42, edge: 0.2 }); thingLine(ink, [[-28, 18.6], [-11.6, 35.2]], oak, pen(0.34, 0.9));
  for (const [x, y] of [[13.5, 46.5], [-1.5, 52.5], [-18, 38.5]]) { ink.fillStyle = colours.thingRed; ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x - 4.4, y - 0.6); ink.lineTo(x, y - 1.3); ink.fill(); }
  const hull = shapeOf([[-23.8, 3.4], [-26, 11], [-28.2, 19.6], [-24.4, 19.4], [-23.4, 16.9], [-15, 15.6], [-14.4, 13.9], [-3, 12.4], [9, 12.3], [9.6, 13.7], [19.6, 14.4], [27.4, 13.4], [26.8, 12.2], [22, 11], [22.4, 6.5, 15.5, 3], [0, 1.4, -23.8, 1.6]]); litShape(ink, hull, oak, [1.4, 19], pen, { light: 0.2, dark: 0.6 });
  ink.save(); ink.clip(hull); for (let y = 3; y < 18; y += 0.85) thingLine(ink, [[-28, y + 1.5], [-8, y], [10, y], [27, y + 1.6]], 'rgb(0 0 0 / 0.2)', pen(0.1, 0.4)); for (const y of [7.2, 10.2, 12.1]) thingLine(ink, [[-28, y + 1.8], [-8, y], [10, y], [27, y + 1.8]], colours.levelElite, pen(0.14, 0.6)); ink.restore();
  for (const [y, from, count] of [[8.1, -20, 12], [11, -18.6, 11]]) for (let at = 0; at < count; at += 1) { const x = from + at * 3.1, up = y + Math.max(0, (Math.abs(x) - 8) * 0.085); ink.fillStyle = colours.thingRed; ink.fillRect(x, up + 0.95, 1.05, 0.62); litPane(ink, colours, x, up, 1.05, 0.95, on * 0.5); ink.fillStyle = colours.houseRoof; ink.fillRect(x + 0.32, up + 0.28, 1.35, 0.4); }
  for (let at = 0; at < 3; at += 1) for (let up = 0; up < 2; up += 1) litPane(ink, colours, -26.6 + at * 1.5 + (up ? -0.4 : 0), 13.4 + up * 2.6, 1, 1.5, on, 1.2);
};
const drawSub = (ink, colours, pen, on) => {
  const steel = colours.thingSteel; for (const x of [-18, -8, 2, 12, 20]) { const block = shapeOf([[x - 1.2, 0], [x - 1, 1.2], [x + 1, 1.2], [x + 1.2, 0]]); litShape(ink, block, colours.thingOak, [0, 1.2], pen, { edge: 0 }); }
  const fins = shapeOf([[-27.6, 4], [-28.8, 7.7], [-26.2, 7.7], [-24, 5.2], [-24, 3], [-26.2, 0.6], [-28.8, 0.6]]); litShape(ink, fins, steel, [0.6, 7.7], pen); for (const y of [-2, -0.7, 0.7, 2]) thingLine(ink, [[-29.7, 4.1], [-30.1, 4.1 + y]], colours.levelElite, pen(0.34, 1));
  const hull = shapeOf([[-29.8, 4.1], [-26, 5.4, -20, 7.1, -13, 7.2], [22, 7.2], [30.2, 7.1, 30.2, 4.1], [30.2, 1.1, 22, 1], [-13, 1], [-20, 1.1, -26, 2.8, -29.8, 4.1]]); litShape(ink, hull, steel, [1, 7.2], pen, { light: 0.3, dark: 0.72, edge: 0.4 });
  const tower = shapeOf([[-1.6, 7], [-1.2, 11.4], [-1, 11.9, -0.4, 11.9], [6.6, 11.9], [7.8, 11.8, 8.3, 7]]); litShape(ink, tower, steel, [7, 11.9], pen, { light: 0.32, dark: 0.45 }); const plane = shapeOf([[2.2, 9.5], [2.4, 9.9], [5.8, 9.9], [6, 9.5]]); litShape(ink, plane, colours.plateSteel, [9.4, 9.9], pen);
  for (const [x, y] of [[1.2, 15], [2.4, 14.2], [4, 13.4]]) thingLine(ink, [[x, 11.8], [x, y]], colours.plateSteel, pen(0.3, 0.9)); ink.beginPath(); for (let x = -14; x < 25; x += 1.5) ink.rect(x, 2.3, 0.8, 0.3); ink.fillStyle = 'rgb(0 0 0 / 0.4)'; ink.fill(); thingLine(ink, [[-20, 5.4], [27, 5.4]], 'rgb(0 0 0 / 0.22)', pen(0.06, 0.5)); for (const x of [5.4, 6.4]) litPane(ink, colours, x, 10.9, 0.6, 0.45, on, 0.9);
};
const JUMBO = { wide: 70.7, high: 19.4, draw: planeOf({ long: 70.7, tube: 6.5, hump: 1.9, low: 2.1, tail: 19.4, engine: 2.7, engines: [0.1, -0.02], stripe: 'plate' }) }, GIANT = { wide: 72.7, high: 24.1, draw: planeOf({ long: 72.7, tube: 8.4, low: 2.2, tail: 24.1, decks: 2, engine: 3.3, engines: [0.1, -0.03], stripe: 'thingOrange' }) };
/* one: how it is said; is: what one weighs is called when that says more */
const THINGS = [
  { kg: 1288, one: 'a car', many: 'cars', wide: 4.9, high: 1.44, draw: drawCar },
  { kg: 10024, one: 'a sailing boat', many: 'sailing boats', wide: 12.4, high: 18.9, draw: drawBoat },
  { kg: 19500, one: 'a full bus', many: 'full buses', wide: 12.1, high: 3.3, draw: drawBus },
  { kg: 41413, one: 'a passenger plane', many: 'passenger planes', wide: 39.5, high: 12.6, draw: planeOf({ long: 39.5, tube: 3.9, low: 1.35, tail: 12.55, engine: 2, engines: [0.075], stripe: 'plate' }) },
  { kg: 62500, one: 'a tank', many: 'tanks', wide: 10.1, high: 3, draw: drawTank },
  { kg: 78000, one: 'a locomotive', many: 'locomotives', wide: 18.4, high: 4.9, draw: drawLoco },
  { kg: 150000, one: 'a whole house', many: 'houses', wide: 7.3, high: HOUSE.ridge, about: true, draw: (ink, colours, pen, on) => houseDraw(ink, colours, pen, on) },
  { kg: 183523, one: 'a jumbo jet', many: 'jumbo jets', ...JUMBO },
  { kg: 277000, one: 'the biggest passenger plane there is', many: 'of the biggest passenger planes', ...GIANT },
  { kg: 396893, one: 'a jumbo jet with everyone on board', many: 'full jumbo jets', ...JUMBO },
  { kg: 560000, one: 'the biggest passenger plane, full', many: 'of the biggest passenger planes, full', ...GIANT },
  { kg: 1210000, one: 'the ship Vasa', many: 'ships like Vasa', wide: 64, high: 52.5, draw: drawVasa },
  { kg: 1494000, one: 'a submarine', many: 'submarines', wide: 60.4, high: 15, draw: drawSub }
];
const thingFor = (kg) => { const thing = THINGS.findLast((one) => one.kg <= kg); return thing ? { thing, count: Math.floor(kg / thing.kg) } : null; };
const THING_BACK = 2600; /* ms the view takes to go back */
const thingsOn = (mine, { thing, count, tall, you, room }) => {
  const colours = stageColours(), gap = Math.max(0.5, thing.wide * 0.07), row = Math.min(count, 7), span = row * thing.wide + (row - 1) * gap; let from = 0, lit = 0;
  const stage = stageOn(mine, (ink, now) => {
    from ||= now + 350; const t = Math.max(0, now - from), { left, wide, top, high } = room(), near = high * 0.97 / (tall * 1.45), fit = (room, aside) => Math.min(near, high * 0.9 / Math.max(thing.high, tall * 1.2), room / (span + aside + 0.8)), small = tall * fit(wide * 0.95, 0.9) < 64, far = small ? fit(wide * 0.97 - 46, 0) : fit(wide * 0.95, 0.9), aside = small ? 28 / far : 0.9, all = small ? (wide * 0.97) / far : span + aside + 0.8, k = reducedMotion.matches ? 1 : plateSmooth(0, THING_BACK, t), px = near * (far / near) ** k;
    lit = plateSmooth(THING_BACK * 0.8, THING_BACK * 1.15, t);
    /* a low, long thing stands in the middle of the room, not down at its edge */
    const y0 = top + high - Math.max(0, high - thing.high * far) * 0.34 * k, end = left + (wide + all * far) / 2 - (small ? 18 : 0.4 * far), you0 = left + wide / 2 + (end - left - wide / 2) * k, thing0 = you0 - (aside + span / 2) * px;
    stagePool(ink, colours, thing0 + (span * 0.06) * px, y0, (span * 0.62 + 1.2) * px, Math.min(high * 0.12, (0.26 + span * 0.02) * px)); const seen = plateSmooth(0.04, 0.4, k);
    for (let at = 0; at < row; at += 1) { const x = thing0 + (at - (row - 1) / 2) * (thing.wide + gap) * px; ink.globalAlpha = seen; stageShadow(ink, x, y0, thing.wide * 0.52 * px, Math.min(thing.wide * 0.03, 0.8) * px); ink.globalAlpha = 1; inMetres(ink, px, x, y0, seen, (pen) => thing.draw(ink, colours, pen, lit)); }
    stageShadow(ink, you0, y0, 0.36 * px); stageYou(ink, you, you0, y0, tall * px);
    if (tall * px < 64 && lit) { ink.globalAlpha = lit; ink.fillStyle = colours.onRoom; ink.font = `600 14px ${getComputedStyle(document.body).fontFamily}`; ink.textAlign = 'center'; ink.fillText('You', you0, y0 - tall * px - 8); ink.globalAlpha = 1; } /* so far away you are small: said once where you stand */
  });
  return stage;
};
const wrapWeighs = async (mine, kg) => {
  const found = thingFor(kg); if (!found) return;
  const { thing, count } = found, { said } = mine, desk = desktopQuery.matches, bar = said.getBoundingClientRect(), tall = Math.max(1.2, Math.min(2.3, (state.body?.cm || 178) / 100)), heavy = (what) => (what < 100000 ? tonnes(what) : `${Math.round(what / 1000)} t`).replace('.', ',').replace(' ', '\u00a0');
  const you = mine.you || await plateYou(wrapFigure()); if (brief !== mine) throw GONE;
  briefSay(mine, `${heavy(kg)} in one year`, TIME_ICON, 'Everything you lifted');
  const stage = thingsOn(mine, { thing, count, tall, you, room: () => (desk ? { left: innerWidth * 0.02, wide: innerWidth * 0.55, top: innerHeight * 0.06, high: innerHeight * 0.8 } : { left: 0, wide: innerWidth, top: 60, high: bar.top - 60 - 36 }) });
  try {
    await briefWait(mine, THING_BACK + 250); buzz(8);
    briefSay(mine, `You lifted ${count > 1 ? `${count} ${thing.many}` : thing.one}`, TIME_ICON, `${count > 1 ? 'Each' : 'It'} weighs ${thing.about ? 'about ' : ''}${heavy(thing.kg)}`); await briefWait(mine, 4300);
  } finally { stage.off(); }
};
