'use strict';
// How the mind works, for someone who has never been there (Marcus, 26 Dec): a guide in
// three steps that opens by itself the first time you come in without notes and with the ? among the brain's tools after that.
//
// "When stuff changes, it needs to update": nothing about a part or a button is written here. The parts come from BRAIN_PARTS
// (21-brain.js), the buttons are read off the screen with their own icon and label, how you look around is insideHow (29-inside.js).
// tools/guide-check.cjs holds it to that.
const GUIDE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.400 9.400a2.700 2.700 0 1 1 3.900 2.500c-.8.450-1.300.95-1.300 1.900"/><circle cx="12" cy="16.900" r="0.600" fill="currentColor"/></svg>';
const guideTool = () => (brainOn() ? `<button class="iconBtn b3dTool guideTool" data-guide="open" aria-label="How your mind works">${GUIDE_ICON}</button>` : '');

/* ---------- a part with nothing in it ---------- */
const partsFull = () => { const has = new Set((loadBrainNotes(), view.brainNotes).map((note) => note.place)); return BRAIN_PARTS.map(({ id }) => (has.has(id) ? 1 : 0)); };
// Nothing is made up to fill it (Marcus, 27 Dec: examples there looked like notes someone had put on his phone, that he could not delete).

/* ---------- the guide ---------- */
let guide = null; /* { step, mine }: mine while the guide itself moves the brain */
const guideButtons = () => [...document.querySelectorAll('.openTools button')].filter((one) => one.getClientRects().length && getComputedStyle(one).visibility !== 'hidden' && one.dataset.guide === undefined);
const GUIDE = [
  { title: 'Your mind', page: () => ['Write or say what you want to keep. It finds its own place.', 'As you write, the word beside + says where it goes. Tap it to choose another place.', 'What belongs together is tied with a line of light.'].map((line) => `<p>${line}</p>`).join('') },
  { title: 'Every kind has its place', page: () => BRAIN_PARTS.map((part, index) => `<button class="guideRow" data-guide="part" data-part="${index}" aria-pressed="${view.brain?.sel === index}" style="--place:var(${part.color})"><i></i><span>${part.name}<small>${part.why}</small></span><em>${part.where}</em></button>`).join('') },
  { title: 'Look around', page: () => `${(inside ? insideHow() : desktopQuery.matches ? ['Two fingers or a drag turn the brain', 'Rest on a part to see it, click to open it'] : ['Swipe over the brain to turn it', 'Tap a part to open it']).map((line) => `<p>${line}</p>`).join('')}${guideButtons().map((one) => `<div class="guideRow">${one.querySelector('svg').outerHTML}<span>${esc(one.getAttribute('aria-label'))}</span></div>`).join('')}` }
];
const guideDraw = (fresh = false) => {
  let box = document.querySelector('.mindGuide');
  if (!box) { box = document.createElement('section'); box.className = 'mindGuide'; box.setAttribute('aria-label', 'How your mind works'); document.body.appendChild(box); if (!veilBusy) box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); }
  const { step } = guide, last = step === GUIDE.length - 1, top = fresh ? 0 : box.querySelector('.guidePage')?.scrollTop || 0;
  box.innerHTML = `<header><h2>${GUIDE[step].title}</h2><button class="iconBtn guideShut" data-guide="shut" aria-label="Close">${ICONS.close}</button>
    <nav aria-label="Steps">${GUIDE.map((one, at) => `<button data-guide="step" data-step="${at}" aria-label="${one.title}"${at === step ? ' aria-current="step"' : ''}><i></i></button>`).join('')}</nav></header>
    <div class="guidePage">${GUIDE[step].page()}</div><button class="textBtn clay guideNext" data-guide="${last ? 'shut' : 'step'}" data-step="${step + 1}">${last ? 'Start' : 'Next'}</button>`;
  const page = box.querySelector('.guidePage'); page.scrollTop = top;
  if (fresh) page.animate([{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], { duration: reducedMotion.matches ? 0 : 260, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
};
const guideOpen = () => { if (!view.brain || view.brain.body) return; wrapPanel(false); /* the same room on the phone, too */ if (view.time) timeClose(); /* the same room on the phone: one of the two */ peekEnd(); guide = { step: 0, mine: false }; document.documentElement.classList.add('guideOn'); guideShow(null); };
const guideClose = () => { if (!guide) return; guide = null; document.documentElement.classList.remove('guideOn'); document.querySelector('.mindGuide')?.remove(); };
/* the brain shows what the guide is about: a part you tap there, else all of it */
const guideShow = (sel, fresh = true) => { guide.mine = true; if (view.brain.sel !== sel || view.brain.note) brainGo({ sel, note: null }); if (inside && sel !== null) insideFly(sel); guide.mine = false; guideDraw(fresh); };
/* you went somewhere yourself: your notes are back */
const guideLeft = () => { if (guide && !guide.mine) guideClose(); };
// By itself once, for someone without notes; never over their Wrapped or brief, where it covered the words: the next time they come in.
const guideFirst = (into) => {
  if (brief || view.wrapOpen || into.sel !== null || into.find || view.sandbox || view.brainNotes.length || tipsSeen().includes('mind')) return;
  try { localStorage.setItem('exodia.tips', JSON.stringify([...tipsSeen(), 'mind'])); } catch { return; } /* it would come back every time */
  guideOpen();
};
/* you write: the list says where it is going. On the computer the box has the cursor by itself, so there it is the first letter */
document.addEventListener('focusin', ({ target }) => { if (guide && target.id === 'draft' && !desktopQuery.matches) guideClose(); });
document.addEventListener('input', ({ target }) => { if (guide && target.id === 'draft') guideClose(); });
document.addEventListener('click', (event) => {
  const hit = view.brain && event.target.closest?.('[data-guide]');
  if (!hit) return;
  event.preventDefault(); event.stopImmediatePropagation();
  const { guide: what, step, part } = hit.dataset;
  if (what === 'open') { if (guide) guideClose(); else guideOpen(); }
  else if (!guide) return;
  else if (what === 'shut') guideShut();
  else if (what === 'step') { guide.step = Number(step); guideShow(null); }
  else if (what === 'part') guideShow(view.brain.sel === Number(part) ? null : Number(part), false);
}, true);
const guideShut = () => { if (view.brain.sel !== null) guideShow(null); guideClose(); };
