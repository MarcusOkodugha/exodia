// What the mouse opens in Mind is what a click opens (Marcus, 28 Dec, the fifth time: "why do I still have to click on projects to see it
// this way, when I hover it looks so bad"): every row of the list, rested on and clicked, piece by piece: words, place on the screen, size,
// colour, how clear. In hover-check.cjs, outside and inside the brain; the row under the mouse stands still through both.
const NOTES = () => {
  openNotes();
  const at = Date.parse('2026-01-05T10:00:00'), made = [
    ['work', 'Fence plan needs a longer drill before the summer guests arrive, with a drawing of every post and the gate at the end'], ['ideas', 'Lantern festival on the hill'], ['work', 'Exodia songs Evening Rain'], ['work', 'Exodia songs Paper Boats'], ['work', 'Exodia needs a slower clock'], ['work', 'Buy lanterns for the lantern festival on the hill'],
    ['todo', 'Call the paint shop'], ['todo', 'Paint the fence'], ['finds', 'Red paint at the paint shop in Hornstull'], ['thoughts', 'The fence looks tierd in the rain'], ['training', 'Slept badly before the long run'], ['training', 'Bench calibration with a slow bar']];
  notes.splice(0, notes.length); for (const [place, text] of made) addNote(text, { forced: place, onDay: false });
  notes.forEach((note, i) => { note.at = at - i * 5e7; note.date = isoOf(new Date(note.at)); note.time = '10:00'; });
  for (let i = 0; i < 20; i++) notes.push({ id: `h${i}more`, place: 'work', text: `Example number ${i}`, date: '2025-12-20', time: '10:00', at: at - 2e9 - i * 1000 });
  notes.find((note) => note.id === 'h0more').project = 'Exodia'; notes.find((note) => note.id === 'h1more').done = true;
  view.brainNotes = notes; saveNotes(); beadsNow();
};
/* everything a row and what is under it show, as the eye sees it */
const LOOK = (index) => {
  document.querySelector('.brainList').getAnimations({ subtree: true }).forEach((one) => one.finish()); /* a slow computer is still folding */
  const row = document.querySelector(index === 'mind' ? '.brainList .mindRow' : `.brainList .muscleRow[data-brain-part="${index}"]`), block = row.nextElementSibling?.matches('.b3dWhy') ? row.nextElementSibling : null, from = row.getBoundingClientRect(), all = [row, ...row.querySelectorAll('*'), ...(block ? block.querySelectorAll('.b3dWhyIn *') : [])];
  const clear = (one) => { let much = 1; for (let at = one; at && !at.matches('.brainList'); at = at.parentElement) much *= Number(getComputedStyle(at).opacity); return much.toFixed(2); };
  const seen = all.filter((one) => one.getClientRects().length).map((one) => { const box = one.getBoundingClientRect(), look = getComputedStyle(one); return [one.tagName, one.dataset.line || '', one.children.length ? '' : one.textContent.trim().slice(0, 30), Math.round(box.left - from.left), Math.round(box.top - from.top), Math.round(box.width), Math.round(box.height), look.color, look.fontSize, look.fontWeight, look.visibility, look.transform, look.textDecorationLine, look.borderStyle, clear(one)].join('|'); });
  return { top: from.top, seen, notes: block ? block.querySelectorAll('.bnNote').length : 0, ends: block ? block.querySelector('.b3dWhyIn').getBoundingClientRect().height : 0, links: block ? block.querySelectorAll('.bnLinkRow').length : 0 };
};
const sameHover = async (page, say, where) => {
  await page.evaluate(NOTES); await page.evaluate('brainGo({ sel: null, note: null }); syncBrainList()');
  let links = 0;
  for (const index of ['mind', 0, 1, 2, 3, 4, 5, 6, 7]) {
    await page.mouse.move(400, 860); await page.waitForFunction("!document.querySelector('.brainList .peekWhy') && !peeked.size", null, { timeout: 6000 }); await page.evaluate("document.querySelector('.brainList').scrollTop = 0; brainGo({ sel: null, note: null })"); await page.waitForTimeout(350);
    const at = await page.evaluate((one) => { const { left, top, height } = document.querySelector(one === 'mind' ? '.brainList .mindRow' : `.brainList .muscleRow[data-brain-part="${one}"]`).getBoundingClientRect(); return [left + 60, top + height / 2, top]; }, index);
    await page.mouse.move(at[0], at[1]); await page.waitForFunction("document.querySelector('.brainList .peekWhy.on')", null, { timeout: 5000 }); await page.waitForTimeout(500); const rest = await page.evaluate(LOOK, index);
    if (process.env.SHOTS && where === 'outside') await page.screenshot({ path: `${process.env.SHOTS}/${index}-1hover.png` });
    await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(700); const click = await page.evaluate(LOOK, index);
    if (process.env.SHOTS && where === 'outside') await page.screenshot({ path: `${process.env.SHOTS}/${index}-2click.png` });
    links += rest.links;
    const other = rest.seen.findIndex((one, i) => one !== click.seen[i]);
    say(rest.seen.length > 3 && other < 0 && rest.ends > 10, `${where}: resting on ${index} looks as a click on it`, other < 0 ? `${rest.seen.length} pieces, ${rest.notes} notes` : `\n  mouse ${rest.seen[other]}\n  click ${click.seen[other]}`);
    say(Math.abs(rest.top - at[2]) < 1 && Math.abs(click.top - at[2]) < 1, `${where}: ${index} stays under the mouse, resting and clicked`, JSON.stringify([at[2], rest.top, click.top]));
  }
  say(links > 3, `${where}: what the notes are tied to is there before a click`, String(links));
  /* from a part you clicked to one below it: nothing jumps until the mouse has left */
  await page.mouse.move(400, 860); await page.waitForFunction("!document.querySelector('.brainList .peekWhy') && !peeked.size", null, { timeout: 6000 });
  await page.evaluate("brainGo({ sel: 1, note: null })"); await page.waitForTimeout(500); const spot = () => page.evaluate(() => { document.querySelector('.brainList').getAnimations({ subtree: true }).forEach((one) => one.finish()); const { left, top, height } = document.querySelector('.brainList .muscleRow[data-brain-part="3"]').getBoundingClientRect(); return [left + 60, top + height / 2]; }), was = await spot();
  await page.mouse.move(...was); await page.waitForTimeout(700); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(500); const is = await spot(); say(Math.abs(is[1] - was[1]) < 1, `${where}: a click below an open part doesn't make the list jump`, JSON.stringify([was, is, await page.evaluate(() => [view.brain.sel, view.brain.note, [...peeked], peekIn, Boolean(writing), document.querySelector('.brainList .muscleList').innerText.slice(0, 300)])]));
  await page.mouse.move(400, 860); say(await page.waitForFunction("!document.querySelector('.brainList .peekWhy') && view.brain.sel === 3", null, { timeout: 5000 }).then(() => true, () => false), `${where}: the one before folds when the mouse has left`);
  /* a click in a note the mouse unfolded: you write there, under the mouse */
  await page.evaluate("brainGo({ sel: null, note: null })"); await page.waitForTimeout(400); const row = await page.evaluate(() => { const { left, top, height } = document.querySelector('.brainList .muscleRow[data-brain-part="0"]').getBoundingClientRect(); return [left + 60, top + height / 2]; }); await page.mouse.move(...row); await page.waitForTimeout(700);
  await page.waitForFunction(() => { const one = document.querySelectorAll('.peekList .bnNote')[4], box = one?.querySelector('.bnText').getBoundingClientRect(), still = window.noteStood === box?.top; window.noteStood = box?.top; return still && one.contains(document.elementFromPoint(box.left + 30, box.top + 9)); }, null, { timeout: 6000, polling: 150 }).catch(() => {}); /* unfolded, also on a slow computer */
  const words = await page.evaluate(() => { const one = document.querySelectorAll('.peekList .bnNote')[4], { left, top } = one.querySelector('.bnText').getBoundingClientRect(); return [left + 30, top + 9, one.dataset.line]; }); await page.mouse.move(words[0], words[1]); await page.waitForTimeout(500); await page.mouse.down(); await page.mouse.up(); await page.waitForFunction('writing', null, { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(200);
  const wrote = await page.evaluate(() => { const box = document.activeElement; return { id: box.dataset?.text, top: box.getBoundingClientRect().top, sel: view.brain.sel, at: getSelection().anchorOffset }; }); say(wrote.id === words[2] && wrote.sel === 0 && Math.abs(wrote.top + 9 - words[1]) < 2 && wrote.at > 0, `${where}: a click in a note there writes in it, where it stood`, JSON.stringify([words, wrote]));
  await page.evaluate("finishNote(); brainGo({ sel: null, note: null })"); await page.mouse.move(400, 860); await page.waitForTimeout(900);
  await sameRead(page, say, where);
};
/* what a note is tied to: resting on it shows it in the brain, a click opens it in the list; nothing of it stands in the middle (Marcus, 29 Dec) */
const sameRead = async (page, say, where) => {
  await page.evaluate("brainGo({ sel: 0, note: null })"); await page.waitForTimeout(600); const at = await page.evaluate(() => { const one = [...document.querySelectorAll('.brainList .bnLink[data-note-link]')].find((it) => it.offsetParent), { left, top, height } = one.getBoundingClientRect(); return [left + 20, top + height / 2, one.dataset.noteLink]; });
  await page.mouse.move(at[0], at[1]); await page.waitForTimeout(900); const over = await page.evaluate(() => peek?.note); await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(1200); const click = await page.evaluate(() => [view.brain.note, document.querySelector('.brainList .bnNote.on:has(.bnTools)')?.dataset.line, document.querySelectorAll('.brainList').length]);
  say(over === at[2] && click[0] === at[2] && click[1] === at[2] && click[2] === 1, `${where}: a linked note shows in the brain at rest, a click opens it in the list`, JSON.stringify([at, over, click]));
  await page.evaluate("brainGo({ sel: null, note: null })"); await page.mouse.move(400, 860); await page.waitForTimeout(900);
};
module.exports = { sameHover };
