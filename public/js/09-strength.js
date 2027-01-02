'use strict';
// Strength levels: the standards tables, the strength web, most impressive lift.

// All time = the heaviest you've ever lifted: the web's solid shape and the anatomy, so one light day never pulls a
// level down. Now = the heaviest of the last 3 months, the web's dotted line (tap "Last 3 months" to swap them).
const STRENGTH_NOW_DAYS = 90;
// Strength is the weight you actually lifted, never an estimate: each lift's heaviest set (warm-ups don't count),
// against Strength Level's one-rep max standards. Reps and RPE never raise it: 290 × 3 at RPE 7 counts as 290, the
// same as a single would. They only break a tie: at the same weight, more reps wins, then the earlier day (the first
// time you did it). Pull-ups count your most reps in one set against Strength Level's reps table.
// Age: Strength Level compares you with lifters your age. A lift counts a little more for teenagers and from 41 on
// (the age coefficients junior and masters powerlifting use: Foster for 14–22, McCulloch from 41); 23 to 40 and no
// age given: no change.
const AGE_COEF = { 14: 1.23, 15: 1.18, 16: 1.13, 17: 1.08, 18: 1.06, 19: 1.04, 20: 1.03, 21: 1.02, 22: 1.01, 41: 1.01, 42: 1.02, 43: 1.031, 44: 1.043, 45: 1.055, 46: 1.068, 47: 1.082, 48: 1.097, 49: 1.113, 50: 1.13, 51: 1.147, 52: 1.165, 53: 1.184, 54: 1.204, 55: 1.225, 56: 1.246, 57: 1.268, 58: 1.291, 59: 1.315, 60: 1.34, 61: 1.366, 62: 1.393, 63: 1.421, 64: 1.45, 65: 1.48, 66: 1.511, 67: 1.543, 68: 1.576, 69: 1.61, 70: 1.645 };
const ageFactor = (age) => { const a = Math.round(Number(age) || 0); if (!a) return 1; if (a < 14) return 1.23; if (a > 70) return Math.min(2, 1.645 + (a - 70) * 0.04); return AGE_COEF[a] || 1; };
const liftStrength = (lift, body) => {
  const since = addDays(todayIso(), -STRENGTH_NOW_DAYS);
  // Pull-ups have two ways to count: most reps in one set, and the most weight added for a set (kg on the belt).
  // Each is kept apart and scored on its own Strength Level table; the better level wins.
  const top = { reps: null, added: null, recentReps: null, recentAdded: null };
  const better = (current, value, tie, set, date, name) => (!current || value > current.value || (value === current.value && tie > current.tie) ? { value, tie, set, date, name } : current);
  for (const session of [...state.sessions].sort((first, second) => (first.date < second.date ? -1 : first.date > second.date ? 1 : 0))) {
    for (const exercise of session.exercises) {
      const named = exercise.name.toLowerCase();
      const names = lift.normal || (lift.normal = lift.names.map(liftName));
      if (!names.includes(liftName(named)) && !names.includes(liftName(MAIN_LIFT[named])) && !lift.match?.test(liftName(named))) continue;
      const bodyLoad = lift.key === 'sit-ups' && HARD_SIT_UP.test(liftName(named));
      for (const set of validSets(exercise)) {
        if (set.warmup) continue;
        const [kg, reps] = [Number(set.kg) || 0, Number(set.reps)];
        const recent = session.date >= since;
        if (lift.reps) {
          /* sit-ups by angle: a 45° or vertical set counts as that many normal sit-ups (vertical also keeps its loaded score below; the better counts) */
          const counted = lift.key === 'sit-ups' ? Math.round(reps * sitUpFactor(liftName(named)) * 10) / 10 : reps;
          if (reps > 0 && (!bodyLoad || lift.key === 'sit-ups')) {
            top.reps = better(top.reps, counted, kg, set, session.date, exercise.name);
            if (recent) top.recentReps = better(top.recentReps, counted, kg, set, session.date, exercise.name);
          }
          if (lift.key === 'sit-ups' && (kg > 0 || (bodyLoad && reps > 0))) {
            // Abs with a load are scored like Strength Level's Cable Crunch table: an estimated one-rep max, so
            // 10 vertical sit-ups at 90 kg bodyweight count as about 120 kg, not 90.
            const load = kg > 0 ? kg : Number(body.kg) || 0;
            const counted = bodyLoad && !(kg > 0) ? { ...set, kg: load, bodyweight: true } : set;
            const one = Math.round(estimate(load, reps > 0 ? reps : 1) * 10) / 10;
            top.added = better(top.added, one, reps, counted, session.date, exercise.name);
            if (recent) top.recentAdded = better(top.recentAdded, one, reps, counted, session.date, exercise.name);
          } else if (kg > 0) {
            top.added = better(top.added, kg, reps, set, session.date, exercise.name);
            if (recent) top.recentAdded = better(top.recentAdded, kg, reps, set, session.date, exercise.name);
          }
        } else if (kg > 0) {
          // Strength Level's standards are one-rep maxes, so a set counts as its estimated 1RM (130 × 10 is about
          // 173, not 130), adjusted for age like Strength Level does. It used to count the weight alone.
          const one = Math.round(estimate(kg, reps > 0 ? reps : 1) * ageFactor(body.age) * 10) / 10;
          top.added = better(top.added, one, kg, set, session.date, exercise.name);
          if (recent) top.recentAdded = better(top.recentAdded, one, kg, set, session.date, exercise.name);
        }
      }
    }
  }
  const marks = standardAt(STANDARDS[lift.key]?.[body.sex], body.kg);
  if (!lift.reps) {
    const best = top.added;
    const recent = top.recentAdded;
    const [ever, now] = [best?.value || 0, recent?.value || 0];
    return { ...lift, value: now, ever, marks, score: levelScore(now, marks), everScore: levelScore(ever, marks), best: best && { ...best, score: levelScore(best.value, marks) }, recent };
  }
  const addedMarks = standardAt(STANDARDS[lift.addedKey || 'pull-ups-added']?.[body.sex], body.kg);
  const pick = (byReps, byAdded) => {
    const repsScore = byReps ? levelScore(byReps.value, marks) : 0;
    const addedScore = byAdded && addedMarks ? levelScore(byAdded.value, addedMarks) : 0;
    return addedScore > repsScore ? { ...byAdded, score: addedScore, weighted: true } : byReps ? { ...byReps, score: repsScore, weighted: false } : null;
  };
  const best = pick(top.reps, top.added);
  const recent = pick(top.recentReps, top.recentAdded);
  // Shown in added kg when the weighted sets are what counts, so the next level reads "+59 kg", not reps.
  return { ...lift, weighted: Boolean(best?.weighted), reps: !best?.weighted, value: recent ? 1 : 0, ever: best ? 1 : 0, marks: best?.weighted ? addedMarks : marks, score: recent?.score || 0, everScore: best?.score || 0, best, recent };
};
// Bodyweight and sex, asked where they're needed (Strength level, and the anatomy's Strength view). Both forms can be
// on screen at once (computer), so each reads its own field.
// Male until you pick Female; what you type is kept as you type it, no Save button (Marcus, 15 Nov).
const bodySexNow = () => view.bodySex || state.body?.sex || 'male';
// Keep the body from the form: returns true when it changed. Height is optional (it lines people up in Train together),
// and so is age (the strength standards adjust for it, as on Strength Level).
const keepBody = (form) => {
  if (view.route === 'friend') return false; /* a form on a friend's page never changes your body */
  const kgText = String(form?.querySelector('.bodyKg')?.value || '').trim();
  const cmText = String(form?.querySelector('.bodyCm')?.value || '').trim();
  const kg = Number(kgText.replace(',', '.'));
  const cm = Math.round(Number(cmText.replace(',', '.')));
  const ageText = String(form?.querySelector('.bodyAge')?.value || '').trim();
  const age = Math.round(Number(ageText));
  view.bodyError = kgText && !(kg >= 30 && kg <= 250) ? 'Type your bodyweight in kg, like 85.' : cmText && !(cm >= 120 && cm <= 230) ? 'Type your height in cm, like 180.' : ageText && !(age >= 12 && age <= 100) ? 'Type your age in years, like 30.' : '';
  const kgOk = kg >= 30 && kg <= 250;
  if (!kgOk && !state.body?.kg) return false;
  const next = { kg: kgOk ? Math.round(kg * 10) / 10 : state.body.kg, sex: bodySexNow(), ...(cm >= 120 && cm <= 230 ? { cm } : state.body?.cm && !cmText ? {} : state.body?.cm ? { cm: state.body.cm } : {}), ...(age >= 12 && age <= 100 ? { age } : state.body?.age && ageText ? { age: state.body.age } : {}) };
  if (state.body?.log || (state.body?.kg && next.kg !== state.body.kg)) next.log = next.kg !== state.body?.kg ? bodyLogWith(state.body, todayIso(), next.kg) : state.body.log; /* a new weight is today's; earlier days keep the old one */
  if (JSON.stringify(next) === JSON.stringify(state.body || {})) return false;
  state.body = next;
  save();
  clearTimeout(view.bodySyncTimer);
  view.bodySyncTimer = setTimeout(syncNow, 800);
  return true;
};
// Typing keeps the numbers right away (no redraw, so the keyboard stays up); leaving the form redraws, so the
// figure and the strength levels change straight away. Return closes the keyboard.
document.addEventListener('input', (event) => {
  const field = event.target.closest?.('.bodyForm .bodyKg, .bodyForm .bodyCm, .bodyForm .bodyAge');
  if (!field) return;
  clearTimeout(view.bodyTypeTimer);
  view.bodyTypeTimer = setTimeout(() => keepBody(field.closest('.bodyForm')), 350);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && event.target.closest?.('.bodyForm .bodyKg, .bodyForm .bodyCm, .bodyForm .bodyAge')) event.target.blur();
});
document.addEventListener('focusout', (event) => {
  const form = event.target.closest?.('.bodyForm');
  if (!form) return;
  setTimeout(() => {
    if (document.activeElement?.closest('.bodyForm')) return;
    clearTimeout(view.bodyTypeTimer);
    keepBody(form);
    view.bodyEdit = false;
    render();
  }, 0);
});
const bodyForm = (title) => `<div class="bodyForm">
    <p class="bodyTitle">${title}</p>
    <p class="bodyText">Strength Level's standards depend on bodyweight, sex and age. Height lines you up next to friends. Saved on your account, on all your devices.</p>
    <div class="segment full bodySex" role="group" aria-label="Sex">${['male', 'female'].map((sex) => `<button class="segmentOption" data-action="body-sex" data-sex="${sex}" aria-pressed="${bodySexNow() === sex}">${sex === 'male' ? 'Male' : 'Female'}</button>`).join('')}<i class="segmentKnob${bodySexNow() === 'female' ? ' on' : ''}" aria-hidden="true"></i></div>
    <div class="bodyFields"><label class="fxSearch bodyField${state.body?.kg ? '' : ' needs'}"><input class="num bodyKg" inputmode="decimal" placeholder="80" aria-label="Bodyweight in kg" value="${esc(state.body?.kg || '')}"><span>kg</span></label><label class="fxSearch bodyField${state.body?.cm ? '' : ' needs'}"><input class="num bodyCm" inputmode="numeric" placeholder="180" aria-label="Height in cm" value="${esc(state.body?.cm || '')}"><span>cm</span></label><label class="fxSearch bodyField"><input class="num bodyAge" inputmode="numeric" placeholder="30" aria-label="Age in years" value="${esc(state.body?.age || '')}"><span>years</span></label></div>
    ${view.bodyError ? `<p class="bodyError">${esc(view.bodyError)}</p>` : ''}
  </div>`;
// Elite in the web is the same metal as its square in the lists: its own colour and its shade in turn, by name from theme.css.
const ELITE_SHADES = ['--eliteDeep', '--levelElite', '--eliteDeep', '--levelElite', '--eliteDeep', '--levelElite', '--eliteDeep', '--levelElite'];
const eliteStops = (places) => places.map((at, index) => [at, `var(${ELITE_SHADES[index]})`]);
const eliteGradient = (id, places, line) => `<linearGradient id="${id}" ${line}>${eliteStops(places).map(([at, colour]) => `<stop offset="${at}" style="stop-color:${colour}"/>`).join('')}</linearGradient>`;
const renderStrength = () => {
  if (!Object.keys(STANDARDS).length) return '';
  // No bodyweight yet: the web shows empty with the form on it, so it's clear what to fill in (one saved on another
  // device arrives with the first sync and the form goes away by itself).
  const known = Boolean(state.body?.kg && state.body?.sex);
  const body = known ? state.body : { kg: 80, sex: 'male' };
  // Open straight away while anything is missing (height included); empty fields glow until filled.
  const askBody = !asFriend && (!known || view.bodyEdit || !state.body?.cm); /* a friend's page never asks: the form would write to your body */
  const lifts = known ? WEB_LIFTS.map((lift) => liftStrength(lift, body)).filter((lift) => lift.marks) : WEB_LIFTS.map((lift) => ({ ...lift, value: 0, ever: 0, score: 0, everScore: 0, marks: [1] }));
  if (lifts.length < 3) return '';
  const top = Math.max(5, ...lifts.map((lift) => lift.everScore));
  // Elite is the outer coloured ring; the spokes run a little past it, further if you go past Elite.
  const outer = Math.min(8, Math.max(5.6, top + 0.25));
  const size = 320;
  const middle = size / 2;
  const radius = 100;
  const angle = (index) => -Math.PI / 2 + (index / lifts.length) * Math.PI * 2;
  const point = (index, score) => [middle + Math.cos(angle(index)) * radius * (Math.min(score, outer) / outer), middle + Math.sin(angle(index)) * radius * (Math.min(score, outer) / outer)];
  const fixed = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
  // Straight edges, or one smooth curve through the corners (Catmull-Rom as cubic Béziers).
  const segment = (points, index) => {
    const [before, from, to, after] = [-1, 0, 1, 2].map((step) => points[(index + step + points.length) % points.length]);
    if (!WEB_CURVE) return `L${fixed(to)}`;
    const control1 = [from[0] + ((to[0] - before[0]) / 6) * WEB_CURVE, from[1] + ((to[1] - before[1]) / 6) * WEB_CURVE];
    const control2 = [to[0] - ((after[0] - from[0]) / 6) * WEB_CURVE, to[1] - ((after[1] - from[1]) / 6) * WEB_CURVE];
    return `C${fixed(control1)} ${fixed(control2)} ${fixed(to)}`;
  };
  const outline = (points) => `M${fixed(points[0])}${points.map((_, index) => segment(points, index)).join('')}Z`;
  const ring = (score) => `<polygon points="${lifts.map((lift, index) => fixed(point(index, score))).join(' ')}"`;
  // The solid shape is all time unless you tap "Last 3 months"; the other one is the dotted line.
  const recent = Boolean(view.webNow);
  const shownScore = (lift) => (recent ? lift.score : lift.everScore);
  const otherScore = (lift) => (recent ? lift.everScore : lift.score);
  const shown = (lift) => (recent ? lift.value : lift.ever);
  const corners = lifts.map((lift, index) => point(index, Math.max(0.15, shownScore(lift))));
  const dotted = lifts.some((lift) => Math.abs(otherScore(lift) - shownScore(lift)) >= 0.05) ? `<path d="${outline(lifts.map((lift, index) => point(index, Math.max(0.15, otherScore(lift)))))}" class="webEverShape"/>` : '';
  // The picture is as wide as its words: long level names on a side corner widen it instead of being cut off.
  let [left, right] = [-6, size + 6];
  const labels = lifts.map((lift, index) => {
    // A corner at the top moves up a line, so its set line never touches the outer ring.
    const [x, y] = [middle + Math.cos(angle(index)) * (radius + 22), middle + Math.sin(angle(index)) * (radius + 22) - (Math.sin(angle(index)) < -0.5 ? 50 : 0)];
    const anchor = Math.abs(x - middle) < 8 ? 'middle' : x > middle ? 'start' : 'end';
    // The set the level comes from, under it; tapping the corner opens that day.
    const source = known && shown(lift) ? (recent ? lift.recent : lift.best) : null;
    const setLine = source ? (lift.key === 'pull-ups' ? (Number(source.set.kg) > 0 ? `+${Number(source.set.kg)} kg × ${source.set.reps}` : `${source.set.reps} reps`) : `${Number(source.set.kg)} × ${source.set.reps}`) : '';
    const wide = Math.max(textWidth(lift.label, '600 21px'), textWidth(`■ ${levelShort(shownScore(lift))} 0.0`, '500 18px'), textWidth('00 Sept 0000', '400 16px'), textWidth(setLine, '400 16px'));
    const [from, to] = anchor === 'middle' ? [x - wide / 2, x + wide / 2] : anchor === 'start' ? [x, x + wide] : [x - wide, x];
    [left, right] = [Math.min(left, from - 4), Math.max(right, to + 4)];
    const swatch = shown(lift) ? `<tspan class="webSwatch ${tierOf(shownScore(lift))?.[2] || 'tierBeg'}">■</tspan> ` : '';
    const level = !known ? '<tspan class="webNone">–</tspan>' : shown(lift) ? `${swatch}${levelShort(shownScore(lift))} <tspan class="webNum">${levelNumber(shownScore(lift))}</tspan>` : `<tspan class="webNone">${lift.ever ? 'Not lately' : 'Not logged'}</tspan>`;
    const corner = `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="webLift">${esc(lift.label)}</text><text x="${x.toFixed(1)}" y="${(y + 22).toFixed(1)}" text-anchor="${anchor}" class="webLevel">${level}</text>`;
    if (!source) return corner;
    const when = parseIso(source.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return `<g class="webCorner" data-action="jump-session" data-date="${source.date}" role="button" aria-label="${esc(lift.label)}: ${setLine}, ${when}, open the day">${corner}<text x="${x.toFixed(1)}" y="${(y + 41).toFixed(1)}" text-anchor="${anchor}" class="webSet">${setLine}</text><text x="${x.toFixed(1)}" y="${(y + 59).toFixed(1)}" text-anchor="${anchor}" class="webSet">${when}</text></g>`;
  }).join('');
  // Same room on both sides, so the web's centre is the screen's centre whatever the labels say.
  const half = Math.max(middle - left, right - middle) + 4;
  // The outline takes each corner's level colour and blends along each edge, so a lift past Elite shines there.
  const colours = lifts.map((lift) => TIER_COLOURS[tierOf(shownScore(lift))?.[2] || 'tierBeg']);
  const edges = `<defs>${corners.map((corner, index) => {
    const next = corners[(index + 1) % corners.length];
    const to = (index + 1) % colours.length, elite = (at) => colours[at] === TIER_COLOURS.tierElite;
    /* an Elite end of an edge is metal: its colour and its shade close together */
    const stops = [...(elite(index) ? eliteStops([0, 0.12, 0.26, 0.42]) : [[0, colours[index]]]), ...(elite(to) ? eliteStops([1, 0.88, 0.74, 0.58]).reverse() : [[1, colours[to]]])];
    return `<linearGradient id="webEdge${index}" gradientUnits="userSpaceOnUse" x1="${corner[0].toFixed(1)}" y1="${corner[1].toFixed(1)}" x2="${next[0].toFixed(1)}" y2="${next[1].toFixed(1)}">${stops.map(([at, colour]) => `<stop offset="${at}" style="stop-color:${colour}"/>`).join('')}</linearGradient>`;
  }).join('')}</defs>${corners.map((corner, index) => `<path d="M${fixed(corner)}${segment(corners, index)}" stroke="url(#webEdge${index})" class="webEdge"/>`).join('')}`;
  // Rings 1 Beginner to 5 Elite, each in its level's colour.
  // Each ring's number, the same scale as the corners' numbers, on the gap between Squat and Bench.
  const gap = -Math.PI / 2 + Math.PI / lifts.length;
  const ringNumbers = [1, 2, 3, 4, 5].map((level) => {
    const reach = radius * (level / outer) * Math.cos(Math.PI / lifts.length);
    return `<text x="${(middle + Math.cos(gap) * reach).toFixed(1)}" y="${(middle + Math.sin(gap) * reach + 4).toFixed(1)}" text-anchor="middle" class="webRingNumber">${level}</text>`;
  }).join('');
  const metal = `<defs>${eliteGradient('eliteRing', [0, 0.16, 0.3, 0.44, 0.58, 0.72, 0.86, 1], 'x2="1" y2="1"')}<radialGradient id="eliteDot" cx="0.35" cy="0.3" r="0.8">${[[0, '--eliteLight'], [0.4, '--levelElite'], [1, '--eliteDeep']].map(([at, name]) => `<stop offset="${at}" style="stop-color:var(${name})"/>`).join('')}</radialGradient>${eliteGradient('eliteChip', [0, 0.04, 0.075, 0.12], 'x2="1" y2="0.12"')}</defs>`;
  const rings = [[1, 'tierBeg'], [2, 'tierNov'], [3, 'tierInt'], [4, 'tierAdv'], [5, 'tierElite']].map(([level, tier]) => `${ring(level)} class="webRing ${tier}"/>`).join('');
  return `<p class="section">Strength level ${known ? `<button class="textBtn bodyEdit" data-action="body-edit">${Math.round(body.kg)} kg${body.cm ? ` · ${body.cm} cm` : ''} · ${body.sex === 'male' ? 'Male' : 'Female'}</button>` : ''}</p>
    <section class="card webCard${known ? '' : ' empty'}">
      ${askBody ? bodyForm(known ? 'Change your bodyweight, height or sex' : 'Add your bodyweight to see your strength level') : ''}
      ${!known ? '' : `<div class="webTop"><p class="webIntro">${asFriend ? 'Their' : 'Your'} best e1RM in each (reps count: 130 × 10 is about 173), against Strength Level's standards for ${asFriend ? 'their' : 'your'} bodyweight</p><p class="webLegend">${[[false, 'All time', 'solid'], [true, 'Last 3 months', 'dotted']].map(([value, label, look]) => `<button class="webPick" data-action="web-now" data-now="${value ? 1 : 0}" aria-pressed="${recent === value}"><i class="${look}"></i>${label}</button>`).join('')}</p></div>`}
      <svg class="web" viewBox="${(middle - half).toFixed(0)} -40 ${(half * 2).toFixed(0)} 394" style="max-width:${Math.round(((half * 2) / 448) * 380)}px" role="img" aria-label="Strength level per lift, ${recent ? 'last 3 months' : 'all time'}: ${lifts.map((lift) => `${lift.label} ${shown(lift) ? levelWord(shownScore(lift)) : 'not logged'}`).join('; ')}">
        ${lifts.map((lift, index) => `<line x1="${middle}" y1="${middle}" x2="${point(index, outer)[0].toFixed(1)}" y2="${point(index, outer)[1].toFixed(1)}" class="webSpoke"/>`).join('')}
        ${metal}${rings}
        ${known ? `<path d="${outline(corners)}" class="webShape"/>
        ${edges}
        ${dotted}` : ''}
        ${lifts.map((lift, index) => shown(lift) ? `<circle cx="${point(index, shownScore(lift))[0].toFixed(1)}" cy="${point(index, shownScore(lift))[1].toFixed(1)}" r="5" class="webDot ${tierOf(shownScore(lift))?.[2] || 'tierBeg'}"/>` : '').join('')}
        ${ringNumbers}
        ${labels}
      </svg>
      ${levelKey('web')}
    </section>`;
};

// How rare a lift is, from counts rather than guesses. Everything here uses the weight you actually lifted.
// - Levels: Strength Level's own definition, the share of people training a lift that each level is stronger than:
//   Beginner 5%, Novice 20%, Intermediate 50%, Advanced 80%, Elite 95% (strengthlevel.com/strength-standards,
//   6,393,746 checked lifts, 16 March 2015 to 10 March 2026). Between two levels the share moves evenly on a log scale.
// - Squat, bench and deadlift: OpenPowerlifting raw meet results, every lifter's best raw lift (openpowerlifting.org
//   rankings, read 5 and 6 November 2026). MEETS_ALL holds, per sex, the exact number of lifters (all bodyweights)
//   who have lifted at least each weight, every 2.5 kg from `from` (the weight 90% of them have lifted) to the
//   record; a weight between two steps counts from the step below it. MEETS holds the same per IPF weight class (999 = the top class): lifters in the class and the kg at
//   the top 50%, 30%, 20%, 10%, 5%, 2%, 1%, 0.5%, 0.2%, 0.1%, 0.05%, 0.02%, then the class record.
// - "1 in N men (women) on Earth": everyone of your sex (UN World Population Prospects 2024: 4.14 bn men and
//   4.09 bn women in 2025) divided by how many have lifted it in a raw meet. A count, not a guess: people who never
//   compete aren't in it. Other lifts have no such count, so they show Strength Level's share of the people who
//   train them; past its Elite there's no recorded share, and the app says so.
//   Example: 15,459 men have deadlifted 300 kg or more raw in a meet (of 330,925): 1 in 268,000 men on Earth.
const LEVEL_BEATS = [0.05, 0.2, 0.5, 0.8, 0.95];
const MEET_SHARES = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005, 0.0002];
const MEETS_ALL = {
  "squat": {
    male: { from: 125, record: 490.5, counts: [259378, 256505, 255081, 251422, 249851, 246644, 244523, 239602, 236299, 231783, 229348, 222646, 219730, 214510, 211792, 203982, 200809, 194162, 191112, 182355, 178575, 171657, 168724, 160618, 154295, 146549, 142696, 133778, 128832, 122225, 119327, 109138, 105605, 98339, 94892, 87270, 84086, 77677, 74803, 68179, 65918, 61334, 56708, 51319, 48743, 44792, 42563, 37894, 35722, 32750, 31268, 27241, 25813, 23387, 22379, 19682, 18596, 16690, 16043, 14457, 12955, 11460, 10859, 9513, 8806, 7840, 7373, 6424, 6060, 5452, 5298, 4327, 4057, 3563, 3343, 2925, 2736, 2527, 2265, 1872, 1754, 1563, 1457, 1226, 1137, 1012, 961, 788, 726, 643, 607, 498, 474, 417, 410, 384, 359, 284, 268, 229, 220, 189, 183, 152, 144, 130, 120, 106, 100, 93, 89, 73, 63, 57, 57, 44, 39, 36, 32, 28, 25, 21, 19, 15, 12, 10, 10, 9, 9, 8, 8, 8, 8, 6, 6, 6, 6, 5, 4, 3, 3, 3, 3, 3, 3, 2, 2] },
    female: { from: 70, record: 320, counts: [122268, 119432, 117332, 114361, 112349, 108658, 105905, 101903, 99111, 94386, 90536, 86039, 82604, 76867, 72998, 68125, 64516, 59043, 55437, 50622, 47379, 42483, 39379, 35407, 32838, 29225, 26828, 24246, 21723, 19030, 16966, 14955, 13630, 11711, 10561, 9164, 8319, 7070, 6356, 5490, 5007, 4243, 3752, 3189, 2891, 2507, 2125, 1798, 1599, 1336, 1173, 1012, 936, 751, 669, 551, 490, 413, 359, 300, 268, 219, 206, 180, 143, 117, 101, 90, 80, 70, 66, 57, 54, 46, 37, 33, 33, 29, 27, 23, 21, 16, 15, 12, 11, 7, 6, 6, 6, 3, 3, 3, 3, 3, 2, 1, 1, 1, 1, 1, 1] },
  },
  "bench-press": {
    male: { from: 85, record: 355, counts: [362508, 356488, 352645, 344805, 339160, 330982, 325488, 313465, 306319, 295501, 287729, 273965, 265491, 252696, 244316, 228485, 219945, 205928, 197416, 183151, 174448, 162762, 154329, 141287, 131994, 120394, 113545, 101792, 95103, 86451, 81370, 71958, 67248, 60233, 56488, 48930, 45400, 40331, 38077, 33422, 29959, 26433, 24644, 20972, 18851, 16552, 15405, 12749, 11596, 9924, 9028, 7580, 6910, 5841, 5259, 4348, 4039, 3492, 2968, 2450, 2178, 1842, 1636, 1324, 1128, 969, 832, 641, 563, 477, 430, 339, 306, 256, 240, 182, 144, 122, 111, 91, 81, 67, 56, 42, 34, 25, 24, 20, 18, 11, 11, 8, 7, 7, 7, 6, 4, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1] },
    female: { from: 40, record: 207.5, counts: [145057, 138962, 133065, 124772, 116630, 106783, 98137, 87834, 79495, 69070, 61003, 52187, 45563, 38134, 32710, 27081, 23178, 19153, 16057, 13106, 11099, 9099, 7551, 6122, 5194, 4160, 3494, 2819, 2382, 1908, 1627, 1315, 1105, 898, 743, 600, 514, 395, 331, 275, 214, 164, 140, 106, 86, 64, 54, 43, 36, 27, 20, 15, 13, 10, 7, 6, 4, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
  },
  "deadlift": {
    male: { from: 152.5, record: 492.5, counts: [298200, 296779, 293940, 292413, 287456, 285736, 281746, 280066, 273762, 271353, 266613, 264958, 257848, 252673, 246041, 242998, 234335, 230014, 223596, 220911, 208108, 204094, 195046, 191136, 180486, 176418, 167141, 163209, 152646, 149410, 141363, 133509, 123039, 118666, 111123, 107023, 97055, 92845, 86185, 83223, 73469, 70253, 64685, 62518, 55150, 52687, 47797, 46214, 41822, 37693, 33496, 31846, 27774, 25808, 22935, 21619, 18825, 17614, 15956, 15459, 12285, 11437, 9901, 9279, 8014, 7592, 6933, 6125, 4931, 4531, 3944, 3622, 3004, 2707, 2356, 2197, 1763, 1594, 1390, 1314, 1049, 960, 842, 809, 699, 639, 505, 458, 378, 345, 292, 261, 208, 178, 147, 139, 117, 111, 97, 94, 72, 66, 54, 51, 36, 33, 26, 19, 16, 16, 13, 11, 11, 10, 9, 8, 8, 8, 5, 5, 5, 5, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1] },
    female: { from: 92.5, record: 297.5, counts: [134474, 132386, 129611, 127581, 122835, 120118, 115829, 113055, 107693, 104183, 98694, 95110, 88606, 84730, 78974, 75280, 69235, 65663, 61097, 56557, 50891, 46569, 41819, 38945, 33738, 30889, 27361, 25296, 21558, 19590, 16953, 15481, 13066, 11738, 10043, 9200, 7983, 6674, 5645, 5061, 4172, 3631, 3153, 2867, 2184, 1937, 1581, 1400, 1139, 987, 816, 738, 615, 562, 497, 382, 305, 267, 221, 197, 147, 125, 109, 105, 84, 78, 62, 56, 38, 29, 27, 22, 18, 12, 9, 9, 7, 6, 6, 5, 4, 2, 1] },
  },
};
const MEETS = {
  "squat": {
    male: { all: 287436, classes: [
      [59, 10878, [120, 140, 152.5, 170, 182.5, 195, 202.5, 210, 225.5, 230.5, 245, 250, 270]],
      [66, 24563, [145, 163, 175, 190, 202.5, 215, 225, 235, 247.5, 252.5, 258.5, 263, 278]],
      [74, 52697, [165, 182.5, 192.5, 207.5, 220, 235, 245, 255, 265, 272.5, 280, 290.5, 341]],
      [83, 79867, [180, 200, 210, 227.5, 240, 255, 265, 275, 288, 297.5, 305, 315.5, 353]],
      [93, 77693, [195, 215, 227.5, 242.5, 257.5, 275, 285, 295.5, 310, 317.5, 330, 340.6, 365.5]],
      [105, 62115, [207.5, 230, 242.5, 260, 275, 295, 305, 317.5, 330, 340, 347.5, 367.5, 398]],
      [120, 37194, [220, 244.9, 260, 280, 297.5, 317.5, 330, 340.5, 355, 367.5, 375, 387.5, 411]],
      [999, 21396, [233.6, 260, 280, 305, 325.5, 350, 370, 390, 412.5, 425, 435, 468, 490.5]]
    ] },
    female: { all: 134157, classes: [
      [47, 4776, [77.5, 90, 97.5, 107.5, 117.5, 127.5, 133, 141, 150, 152.5, 155, 165, 170.5]],
      [52, 12894, [87.5, 100, 107.5, 120, 127.5, 140, 145, 152.5, 160, 165, 171.5, 175, 182.5]],
      [57, 20914, [97.5, 110, 117.5, 127.5, 137.5, 150, 157.5, 165, 172.5, 180, 186.5, 190, 220]],
      [63, 30897, [102.5, 115, 125, 137.5, 145.5, 157.5, 167.5, 175, 182.5, 190, 200, 208, 230.5]],
      [69, 30366, [110, 122.5, 132.5, 145, 155, 170, 177.5, 187.5, 197.5, 205, 210, 220, 227.5]],
      [76, 28059, [115, 130, 140, 152.5, 165, 180, 190, 200, 207.5, 215, 225, 232.5, 282.5]],
      [84, 19705, [117.9, 135, 145, 160, 170, 185, 195, 205, 220, 227, 230, 245, 290]],
      [999, 22524, [125, 142.5, 155, 172.5, 187.5, 205, 217.5, 230, 250, 265, 276.5, 282.5, 320]]
    ] },
  },
  "bench-press": {
    male: { all: 403233, classes: [
      [59, 16970, [80, 95, 102.5, 115, 125, 140, 155, 168.5, 180, 187, 192.5, 200, 211]],
      [66, 35435, [95, 107.5, 115, 127.5, 137.5, 150, 158.7, 168, 180, 191, 197.5, 207, 222.5]],
      [74, 73543, [110, 120.2, 130, 140, 150, 160, 170, 177.5, 190, 197.5, 210, 220, 250.5]],
      [83, 111463, [122.5, 135, 142.8, 155, 165, 177.5, 185.9, 195, 205, 212.5, 220, 230, 250]],
      [93, 105881, [132.5, 147.4, 155, 170, 180, 192.5, 200, 208.6, 220, 227.5, 235, 247.5, 280]],
      [105, 88053, [145, 160, 170, 183.7, 195, 210, 218, 227.5, 238.1, 245, 252.5, 261, 290]],
      [120, 55205, [155, 172.5, 185, 200, 210.9, 226.8, 235, 245, 255, 265, 272.1, 280, 310]],
      [999, 32810, [165, 185.9, 200, 217.5, 230, 247.5, 260, 272.1, 285, 294.8, 305, 312.5, 355]]
    ] },
    female: { all: 160003, classes: [
      [47, 6275, [45, 52.1, 57.5, 65, 72.5, 80, 90, 98, 107.5, 112, 118, 127.5, 135]],
      [52, 16974, [50, 57.5, 61, 70, 75, 85, 92.5, 100, 107.5, 114, 126, 130, 141]],
      [57, 25981, [52.5, 60, 65.7, 75, 82.5, 90, 97.5, 105, 113, 120, 125, 133.5, 143]],
      [63, 37111, [57.5, 65, 70, 77.5, 85, 95, 102.5, 110, 117.5, 123, 132.5, 137.5, 145]],
      [69, 35940, [60, 70, 75, 82.5, 92.5, 102.5, 110, 117.5, 127, 135, 142.5, 147.5, 158]],
      [76, 32583, [62.5, 72.5, 77.5, 87.5, 97.5, 110, 117.5, 125, 132.5, 140, 145, 150.5, 170.5]],
      [84, 22858, [65, 74.8, 80, 90, 100, 112.5, 122.5, 131, 140, 147, 152.5, 160, 172.5]],
      [999, 26495, [67.5, 77.5, 85, 95, 105, 117.9, 130, 138.3, 150, 160, 167.5, 177.5, 207.5]]
    ] },
  },
  "deadlift": {
    male: { all: 330925, classes: [
      [59, 12444, [150, 170, 182.5, 200, 215, 227.5, 240, 250, 262.5, 275.5, 283.5, 293, 303]],
      [66, 27769, [175, 195, 205, 222, 235, 250, 260.5, 272.5, 285, 295, 300, 308, 345]],
      [74, 59854, [195, 212.5, 225, 240, 252.5, 270, 280, 290, 302.5, 310.5, 320, 330.5, 365]],
      [83, 91478, [210, 230, 240, 257.5, 272.5, 288, 300, 310, 322.5, 332.5, 342.5, 360, 405]],
      [93, 88527, [225, 245, 255, 272.5, 287.5, 305, 317.5, 327.5, 340, 352.5, 362.5, 375, 413]],
      [105, 72508, [235, 257.5, 270, 287.5, 302.5, 320, 332, 342.5, 360, 370, 380, 390, 447.5]],
      [120, 44528, [245, 270, 280.5, 300, 317.5, 335, 347.5, 362.5, 377.5, 385.5, 400, 415, 472.5]],
      [999, 26210, [250, 277.5, 292.5, 317.5, 332.5, 352.5, 367.5, 380, 400, 410, 418.5, 437.5, 492.5]]
    ] },
    female: { all: 149764, classes: [
      [47, 5333, [100, 112.5, 120, 132.5, 142.5, 152.5, 160, 167.5, 175, 186, 188.5, 197.5, 212.5]],
      [52, 14852, [110, 122.5, 130, 142.5, 152.5, 162.5, 170, 177.5, 185, 190, 200, 207.5, 220.5]],
      [57, 23504, [117.5, 132.5, 140, 152.5, 162.5, 173, 182.5, 190, 200, 205, 212.5, 225, 238]],
      [63, 34508, [125, 140, 147.5, 160, 170, 182.5, 190, 200, 210, 216, 226, 232.5, 241.5]],
      [69, 33976, [130, 145, 155, 167.5, 180, 192.5, 201, 210, 222.5, 230, 240, 242.5, 260]],
      [76, 30995, [137.5, 150, 160, 175, 186, 200, 210, 220, 230, 240, 250, 261.5, 280]],
      [84, 21690, [140, 155, 165, 180, 192.5, 205, 217.5, 227.5, 240, 252.6, 262.5, 270, 282.5]],
      [999, 25347, [142.8, 160, 170, 185, 200, 212.5, 227.5, 237.5, 255, 262.5, 272.5, 289, 297.5]]
    ] },
  },
};
// The share of people training a lift who are at least this strong, from Strength Level's levels (score 1 … 5).
const topShare = (score) => {
  if (score >= 5) return 1 - LEVEL_BEATS[4];
  if (score < 1) return 1 - LEVEL_BEATS[0] * Math.max(0, score);
  const index = Math.floor(score) - 1;
  const [from, to] = [1 - LEVEL_BEATS[index], 1 - LEVEL_BEATS[index + 1]];
  return from * (to / from) ** (score - Math.floor(score));
};
// How many raw meet lifters of your sex have lifted at least this: null below the 90% mark, 0 past the record.
const meetCount = (key, sex, kg) => {
  const meets = MEETS_ALL[key]?.[sex];
  if (!meets || kg < meets.from) return null;
  if (kg > meets.record) return 0;
  return meets.counts[Math.min(meets.counts.length - 1, Math.floor((kg - meets.from) / 2.5 + 1e-9))];
};
const IPF_CLASSES = { male: [59, 66, 74, 83, 93, 105, 120], female: [47, 52, 57, 63, 69, 76, 84] };
// Your share of your weight class in raw meets, or null when you're below its middle.
const meetShare = (key, sex, bodyweight, kg) => {
  const meets = MEETS[key]?.[sex];
  if (!meets) return null;
  const limit = IPF_CLASSES[sex].find((top) => bodyweight <= top) || 999;
  const [, lifters, marks] = meets.classes.find(([top]) => top === limit);
  const shares = [...MEET_SHARES, 1 / lifters];
  if (kg < marks[0]) return null;
  const above = marks.findIndex((mark) => mark > kg);
  if (above === -1) return { share: 1 / lifters, lifters, limit };
  return { share: shares[above - 1] * (shares[above] / shares[above - 1]) ** ((kg - marks[above - 1]) / (marks[above] - marks[above - 1])), lifters, limit };
};
const shareText = (share) => `${Number((share * 100).toPrecision(share < 0.01 ? 1 : 2))}%`;
// Your most impressive lift: the heaviest set you actually did, its level and how rare that weight is. Lifts are
// compared by level (actual kg against Strength Level for your bodyweight). Your best squat, bench or deadlift always
// shows, and under it your best other lift (overhead press, split squat…).
const BIG_KEYS = ['squat', 'bench-press', 'deadlift'];
// Everyone on Earth of your sex (UN World Population Prospects 2024, 2025): men and women.
const ON_EARTH = { male: 4.14e9, female: 4.09e9 };
// The weight for a level (the reverse of levelScore): past Elite it keeps going by the Advanced→Elite step.
const kgAtScore = (marks, score) => {
  if (score < 1) return marks[0] * score;
  if (score >= 5) return marks[4] + (score - 5) * (marks[4] - marks[3]);
  const index = Math.floor(score) - 1;
  return marks[index] + (score - index - 1) * (marks[index + 1] - marks[index]);
};
const plain = (number) => (number >= 1e6 ? `${Number((number / 1e6).toPrecision(2))} million` : Number(number.toPrecision(3)).toLocaleString('en-GB'));
const LIFT_VERB = { squat: 'squatted', 'bench-press': 'benched', deadlift: 'deadlifted' };
// How rare, world first. Squat, bench, deadlift: 1 in how many men (women) on Earth have lifted it in a raw meet.
// Other lifts have no world count, so they're matched by level: the deadlift at the same Strength Level level for
// your bodyweight, and its meet count. Strength Level's share of the people who train the lift goes in the sentence.
// Below the meet tables (light lifts, where most people who can lift it never compete) there is no world number.
const rarityOf = (lift, body) => {
  const { value, score } = lift.best;
  const people = body.sex === 'male' ? 'men' : 'women';
  const big = BIG_KEYS.includes(lift.key);
  const deadlift = !big && standardAt(STANDARDS.deadlift[body.sex], body.kg);
  const matched = deadlift ? Math.round(kgAtScore(deadlift, score) / 2.5) * 2.5 : 0;
  const count = big ? meetCount(lift.key, body.sex, value) : meetCount('deadlift', body.sex, matched);
  const share = topShare(score);
  const trained = `Among people who train it: ${score >= 5 ? 'past Elite, stronger than 95%' : share <= 0.5 ? `1 in ${Math.round(1 / share)} lift this much` : `stronger than ${Math.max(1, Math.round((1 - share) * 100))}%`} (Strength Level).`;
  const level = Math.floor(score);
  const tiles = [];
  if (big && score >= 5) {
    const inClass = meetShare(lift.key, body.sex, body.kg, value);
    if (inClass) tiles.push({ label: view.route === 'friend' ? 'Weight class' : 'Your weight class', value: `Top ${shareText(inClass.share)}`, sub: inClass.limit === 999 ? `over ${IPF_CLASSES[body.sex].at(-1)} kg, raw` : `up to ${inClass.limit} kg, raw` });
  }
  const unit = (mark) => (lift.reps ? `${Math.ceil(mark)} reps` : lift.weighted ? `+${Math.round(mark)} kg` : `${Math.round(mark)} kg`);
  if (level < 5) tiles.push({ label: 'Next level', value: unit(lift.marks[level]), sub: LEVELS[level] });
  else if (!big) tiles.push({ label: 'Over Elite', value: `+${Math.round((value / lift.marks[4] - 1) * 100)}%`, sub: `Elite is ${unit(lift.marks[4])}` });
  if (count === 0) return { meet: true, tiles, rare: `No ${body.sex === 'male' ? 'man' : 'woman'} has lifted more`, sentence: `Heavier than every raw meet result on record (OpenPowerlifting). ${trained}` };
  if (count) {
    const sentence = big ? `${count.toLocaleString('en-GB')} ${people} in the world have ${LIFT_VERB[lift.key]} ${value} kg or more in a raw meet. ${trained}` : `Matched by level: as rare as a ${matched} kg deadlift at ${view.route === 'friend' ? 'their' : 'your'} bodyweight, which ${count.toLocaleString('en-GB')} ${people} in the world have done in a raw meet. ${trained}`;
    return { meet: true, tiles, rare: `1 in ${plain(ON_EARTH[body.sex] / count)} ${people} on Earth`, sentence };
  }
  return { meet: false, tiles, rare: score >= 5 ? 'Past Elite' : share <= 0.5 ? `1 in ${Math.round(1 / share)} who train it` : `Stronger than ${Math.max(1, Math.round((1 - share) * 100))}% who train it`, sentence: 'Strength Level, for your bodyweight. Most people who can lift this never compete, so there is no world count at this weight.' };
};
const impressiveLifts = () => remember(`impressive|${state.body?.kg}|${state.body?.sex}|${state.body?.age}`, impressiveLiftsFresh); /* the same until your log or body changes */
const impressiveLiftsFresh = () => {
  const body = state.body;
  if (!body?.kg || !body?.sex) return [];
  const ranked = [...WEB_LIFTS, ...OTHER_LIFTS].map((lift) => liftStrength(lift, body)).filter((lift) => lift.marks && lift.best?.score > 0).sort((first, second) => second.best.score - first.best.score);
  const big = ranked.find((lift) => BIG_KEYS.includes(lift.key));
  const other = ranked.find((lift) => !BIG_KEYS.includes(lift.key));
  const shown = [big, other].filter(Boolean);
  return shown.map((lift) => ({ lift, ...rarityOf(lift, body) }));
};
const renderImpressive = () => {
  const found = impressiveLifts();
  if (!found.length) return '';
  const setText = (lift) => {
    const { set } = lift.best;
    const kg = Number(set.kg);
    return lift.key === 'pull-ups' ? (kg > 0 ? `+${kg} kg × ${set.reps}` : `${set.reps} reps`) : `${kg} kg × ${set.reps}`;
  };
  return `<p class="section">Your most impressive lift</p>
    <div class="feat">
      ${found.map(({ lift, tiles, rare, sentence }) => `<div class="featItem">
        <p class="featTop"><span class="featLift">${esc(BIG_KEYS.includes(lift.key) ? lift.best.name : lift.label)} <span class="featKg num">${setText(lift)}</span></span><span class="featLevel${lift.best.score >= 5 ? ' eliteWords' : ''}"><i class="muscleSwatch ${tierOf(lift.best.score)?.[2] || 'tierBeg'}"></i>${levelWord(lift.best.score)} <span class="num">${levelNumber(lift.best.score)}</span></span></p>
        <p class="featRare num">${rare}</p>
        <p class="featFact">${sentence}</p>
        ${tiles.length ? `<div class="tiles featTiles">${tiles.map((tile) => `<div class="tile"><p class="tileLabel featCaption">${tile.label}</p><p class="tileValue num">${tile.value}</p><p class="tileSub">${tile.sub}</p></div>`).join('')}</div>` : ''}
      </div>`).join('')}
      <p class="featSource">Strength Level: 6.4 million checked lifts, 2015–2026.${found.some((item) => item.meet) ? ` OpenPowerlifting: every raw meet result. UN World Population Prospects 2024: ${state.body.sex === 'male' ? '4.14 bn men' : '4.09 bn women'}.` : ''}</p>
    </div>`;
};
// Computer: your SBD total at the top of the right panel on every page, in its top margin (no room of its own); it
// scrolls away with the panel.
const rightTotal = () => {
  const total = sbdTotal();
  return total ? `<div class="rightTotal">${total}</div>` : '';
};
// The computer lays the phone out side by side (Marcus, 26 Dec: "someone used to the phone feels at home on the computer"):
// the menu left, Home in the middle, Trends right, the same Trends as a swipe away on the phone. A muscle or a note you
// tap takes the right side with its details; its × (or Escape, or the same tap again) brings Trends back where it stood.
// The Trends page itself keeps the wide charts in the middle, so there the right side holds what the phone shows under them.
// view.aside: { kind: 'muscle' | 'note', key }, or null for Trends.
const asideRoute = () => desktopQuery.matches && !['friend', 'together'].includes(view.route);
const asideFits = () => asideRoute() && !view.body3dOpen && !view.brain;
// asidePeek: what the mouse rests on, over the right side until it's gone (43-shows.js). What is there stays as it is under it, scroll and figure
// too. A click makes it the right side's own.
let asidePeek = null; /* { kind, key, top } */
const asideDraw = (top) => {
  const seen = asidePeek; asidePeek = null;
  view.rightTo = top;
  render();
  if (!seen && !reducedMotion.matches) document.querySelector('.asideIn')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
};
const asideOpen = (kind, key) => {
  if (!view.aside) view.asideFrom = document.querySelector('.right')?.scrollTop || 0;
  view.aside = { kind, key };
  if (asideFits()) asideDraw(0); else view.asideLate = true; /* picked on the figure full screen: drawn when that closes */
};
const asideGone = () => {
  if (!view.aside) return;
  view.aside = null;
  if (asideFits()) asideDraw(view.asideFrom || 0); else view.asideLate = true;
};
const asideShut = () => { if (view.aside?.kind === 'muscle' && view.musclePick) pickMuscle(null); else asideGone(); };
const asideHead = (small, title, level = '') => `<p class="eyebrow">${small}</p><div class="titleRow"><h2 class="title">${title}</h2>${level}<button class="iconBtn asideClose" data-action="aside-close" aria-label="Close, back to Trends">${ICONS.close}</button></div>`;
const asideMuscle = (key) => {
  const load = muscleLoad(), strength = view.muscleMode === 'strength', why = muscleWhy(key);
  /* your figure comes along, unless it already stands in the middle */
  const figure = view.route === 'trends' ? '' : body3dSlot('one', [body3dPerson('me', state.name || '', state.body?.cm, strength ? strengthColour : recoveryColour(load), strength ? strengthLabel : recoveryLabel)], '') || '';
  return `${asideHead(MUSCLE_LATIN[key] || '', esc(MUSCLES.find(([one]) => one === key)[1]), muscleOwn(key))}
    ${figure ? `<div class="muscles has3d picking">${figure}</div>` : ''}
    <div class="asideWhy">${why}<p class="b3iHead">Recovery</p><p class="b3iNext">${recoverySays(load, key)}</p>${lastTrained()[key] ? `<p class="b3iSet">Trained ${plainWhen(lastTrained()[key])} · ${setsSays(load, key)}</p>` : ''}</div>`;
};
const asideTrend = (key) => { /* a lift of a day under the mouse, as a click shows it */
  const cut = key.indexOf('|'), { trendOpen, chartPick } = view; Object.assign(view, SHOWS['open-trend']({ on: key.slice(0, cut), name: key.slice(cut + 1) }));
  const html = `<div class="trendsPage trendsSide"><h2 class="title">Trends</h2>${trendList()}</div>`; Object.assign(view, { trendOpen, chartPick }); return html;
};
const asideTells = ({ kind, key }) => {
  if (kind === 'trend') return asideTrend(key);
  const note = kind === 'note' && notesOn() && seenNotes().find((one) => one.id === key);
  return note ? `${asideHead(dayLabel(isoOf(note.at)), placeOf(note.place).name)}<div class="asideNote">${noteRow(note)}${tieCould(note)}</div>` : kind === 'note' ? '' : asideMuscle(key);
};
const asideHtml = () => {
  if (!view.aside || !asideRoute()) return '';
  const html = asideTells(view.aside);
  if (!html) { view.aside = null; view.rightTo ??= view.asideFrom || 0; return ''; } /* deleted or locked: Trends is back */
  return `<div class="asideIn">${html}</div>`;
};
const asidePeekHtml = () => {
  if (!asidePeek || !asideFits()) return '';
  const was = view.noteOpen2; if (asidePeek.kind === 'note') view.noteOpen2 = asidePeek.key; /* open, as a click opens it */
  const html = asideTells(asidePeek); view.noteOpen2 = was;
  return html && `<div class="asidePeek" style="top: ${asidePeek.top}px"><div class="asideIn">${html}</div></div>`;
};
const asideRest = (kind, key) => {
  const right = document.querySelector('.right'); right?.querySelector('.asidePeek')?.remove();
  asidePeek = right && key && asideFits() && view.aside?.key !== key ? { kind, key, top: right.scrollTop } : null;
  if (asidePeek) right.insertAdjacentHTML('beforeend', asidePeekHtml());
  right?.classList.toggle('peeks', Boolean(right.querySelector(':scope > .asidePeek')));
};
const rightHtml = () => `${rightOwn()}${asidePeekHtml()}`;
/* A friend's page: your own Trends beside their body read as theirs, so the right side rests (Marcus, 2 Jan). Its column stays: nothing moves. */
const rightRests = () => view.route === 'friend' && featureOn('friends');
const rightOwn = () => rightRests() ? '' : asideHtml() || `${rightTotal()}<div class="asideIn">${view.route === 'trends' ? `<div class="rightTrends">${renderStrength()}${renderVolume()}${renderImpressive()}</div>` : renderTrends(true)}</div>`;

const SHORT_NAMES = { 'Bench Press': 'Bench', 'Pause Bench Press': 'P.bench', 'Close-Grip Bench Press': 'CG bench', 'Dumbbell Bench Press': 'DB', 'Incline Bench Press': 'Inc', 'Incline Dumbbell Press': 'Inc DB', 'Overhead Press': 'OHP', 'Deadlift': 'DL', 'Stiff-Legged Deadlift': 'SLDL', 'Romanian Deadlift': 'RDL', 'Squat': 'SQ', 'Hack Squat': 'Hack', 'Leg Press': 'Leg press', 'Leg Extension': 'Leg ext', 'Lat Pulldown': 'Lat pull', 'Hip Thrust': 'Thrust', 'Barbell Curl': 'Curl' };

const dayName = (session) => {
  const peaks = topSets(session).map(({ name, set }) => `${SHORT_NAMES[name] || name}${prKind(name, session.date, set) === 'max' ? ' PR' : ''} ${set.kg}×${set.reps}`);
  const text = [...peaks, ...(session.cardio ? [`${movementKind(session)} ${session.cardio}m`] : [])].join(', ') || 'Session';
  return session.label ? `${text} · ${session.label}` : text;
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// The lifts a search names ("bench" is Bench Press), the most specific only: "incline bench" is not also Bench Press.
const liftPatterns = new Map(); /* one pattern per name, built once */
const liftPattern = (alias) => { let pattern = liftPatterns.get(alias); if (!pattern) liftPatterns.set(alias, pattern = new RegExp(`(^|[^a-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z])`)); return pattern; };
const searchLifts = (text) => {
  const names = [...new Set([...LIBRARY.map((entry) => entry.name), ...state.sessions.flatMap((session) => session.exercises.map((exercise) => exercise.name))])];
  const mentioned = names.filter((name) => [name.toLowerCase(), ...(libraryEntry(name)?.aliases || [])].some((alias) => liftPattern(alias).test(text)));
  return mentioned.filter((name) => !mentioned.some((other) => other !== name && other.toLowerCase().includes(name.toLowerCase())));
};
// Weights and reps in a search: "100 kg", "x5", "for 5", "5 reps", "5rm"; small bare numbers are reps. Dates are skipped.
const searchNumbers = (text) => {
  const kgs = [];
  const reps = [];
  for (const match of text.replace(/\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g, ' ').replace(/\b(19|20)\d{2}\b/g, ' ').replace(/\be1rm\b|\b1\s?rm\b/g, ' ').matchAll(/(for\s+|x\s*|×\s*)?(\d+(?:[.,]\d+)?)\s*(kg|kilos?|reps?|rm\b)?/g)) {
    const value = Number(match[2].replace(',', '.'));
    if (match[3]?.startsWith('rep') || match[3] === 'rm' || match[1] || (value < 20 && !match[3])) reps.push(value);
    else kgs.push(value);
  }
  return { kgs, reps };
};
