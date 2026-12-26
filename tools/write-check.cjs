// Writing in a note as in Apple's Notes (17h-write.js): the cursor, new lines, lists, bold, bigger, undo, paste, a picture with +,
// the box that adds to the note you were in. Phone and computer. Run: sh tools/with-server.sh node tools/write-check.cjs
const { chromium } = require('playwright');
let fails = 0;
const NOTES = [
 { id:'n1', text:'Ramen place at Hornstull, Kang recommended the spicy miso one', place:'finds', at:0 },
 { id:'n2', text:'Buy new lifting belt on saturday', place:'todo', at:1 },
 { id:'n3', text:'Exodia should show how a week felt, not only what was lifted. A quiet page with three lines on Sunday evening: what went up, what is tired, and one thing to try. No numbers bigger than they need to be, and nothing that shouts at you when you open it.', place:'ideas', at:2 },
 { id:'n4', text:'See https://www.example.com/a/long/page about sleep and light', place:'finds', at:3, lines:[{at:5,text:'He said mornings matter most'}] },
 { id:'n5', text:'Groceries\nMilk\nEggs\nBread', place:'todo', at:4 }];
const open = async ({ desk=false, dark=false, hash='#/notes', notes=NOTES, scale=1 }={}) => {
  const browser = await chromium.launch();
  const context = await browser.newContext(desk ? { viewport:{width:1440,height:900}, serviceWorkers:'block', deviceScaleFactor:scale } : { viewport:{width:393,height:852}, hasTouch:true, isMobile:true, serviceWorkers:'block', deviceScaleFactor:scale });
  const page = await context.newPage(); page.errors=[]; page.on('pageerror',(e)=>page.errors.push(e.message));
  await page.route('**/api/**', r=>{const p=new URL(r.request().url()).pathname; r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(p==='/api/sync'?{admin:true,cursor:1,sessions:[],meta:null}:p==='/api/letter'?{letters:[]}:{})})});
  await page.route('https://cdn.jsdelivr.net/**', r=>r.abort());
  await page.addInitScript((notes)=>{ if(!localStorage.getItem('exodia.v1')){ const now=Date.now(); localStorage.setItem('exodia.v1',JSON.stringify({version:1,deviceId:'w',name:'Test',started:true,bests:{},body:{kg:90,sex:'male',cm:185},sessions:[{date:'2026-12-01',cardio:0,exercises:[{name:'Squat',sets:[{kg:'100',reps:'5'}]}]}],log:[]})); localStorage.setItem('exodia.bodyAsked','1'); localStorage.setItem('exodia.highlightsSeen','hands,instant,paste,seethrough'); window.__notes=notes.map(n=>({...n,at:now-n.at*3600000*5,lines:n.lines?.map(l=>({...l,at:now-l.at*60000}))})); } }, notes);
  await page.goto(`${process.env.BASE}/#/`);
  await page.waitForFunction(()=>typeof noteSyncOn==='function'&&noteSyncOn(),null,{timeout:20000});
  await page.evaluate((h)=>{ openNotes(); if(window.__notes){ notes=window.__notes.map(wholeNote); saveNotes(); } location.hash=h; },hash);
  await page.waitForTimeout(1500);
  return { browser, page };
};
const run=async(desk)=>{ const {browser,page}=await open({desk}); const T=desk?'desk ':'phone '; const ok=(n,r,f)=>{ if (!r) fails += 1; console.log(`${r ? 'ok  ' : 'FAIL'} ${T}${n}${r ? '' : ` ${JSON.stringify(f)?.slice(0, 500)}`}`); };
 const sel=id=>`#note-${id} .noteBody .noteText`; const part=id=>page.evaluate(i=>{const n=notes.find(n=>n.id===i);return n&&{text:n.text,look:n.look,lines:n.lines,files:n.files?.length}},id);
 const click=async(id,off)=>{ await page.evaluate(([s])=>document.querySelector(s).scrollIntoView({block:'center'}),[sel(id)]); await page.waitForTimeout(80); const p=await page.evaluate(([s,off])=>{const box=document.querySelector(s),r=boxRead(box);const range=document.createRange();range.setStart(...pointOf(box,r,off));range.collapse(true);const c=range.getClientRects()[0]||box.getBoundingClientRect();return [c.left+0.5,c.top+c.height/2]},[sel(id),off]); if(desk)await page.mouse.click(...p);else await page.touchscreen.tap(...p); await page.waitForTimeout(150); return page.evaluate(()=>{const b=writingIn();return b?picked(b,boxRead(b)):null}); };
 const blur=async()=>{await page.evaluate(()=>document.activeElement.blur());await page.waitForTimeout(150)}; const k=(...a)=>a.reduce((p,x)=>p.then(()=>page.keyboard.press(x)),Promise.resolve()), mod='Control';
 let at=await click('n2',7); ok('cursor lands after the letter',at?.[0]===7,at);
await page.keyboard.type('big '); await k('Enter'); await page.keyboard.type('x'); await blur(); let n=await part('n2'); ok('typing and Enter in the middle',n.text==='Buy newbig \nx lifting belt on saturday',n);
 at=await click('n5',21-0); at=await page.evaluate(()=>{const b=writingIn();pick(b,boxRead(b).text.length);return 1}); await k('Enter'); await page.keyboard.type('- a'); await k('Enter'); await page.keyboard.type('b'); await k('Enter','Enter'); await page.keyboard.type('end'); await blur(); n=await part('n5'); ok('list goes on and ends',n.text==='Groceries\nMilk\nEggs\nBread\n- a\n- b\nend',n);
 await click('n5',3); await page.click('.dock [data-write="big"]'); let st=await page.evaluate(()=>[document.querySelector('.dock [data-write="big"]').ariaPressed,picked(writingIn(),boxRead(writingIn())),writingIn().innerHTML]); ok('bigger pressed, cursor stays',st[0]==='true'&&st[1][0]===3,st);
 await k('End'); await k('Enter'); await page.keyboard.type('plain'); st=await page.evaluate(()=>writingIn().innerHTML);await blur(); n=await part('n5'); ok('big line, next plain',JSON.stringify(n.look?.h)==='[[0,9]]'&&n.text.startsWith('Groceries\nplain\nMilk'),[n,st]);
 await click('n5',3); await page.click('.dock [data-write="big"]'); await blur(); n=await part('n5'); ok('big off again',!n.look,n);
 await click('n5',12); await page.evaluate(()=>pick(writingIn(),10,15)); await k(mod+'+b'); await blur(); n=await part('n5'); ok('bold word',JSON.stringify(n.look?.b)==='[[10,15]]',n);
 ok('drawn bold',await page.evaluate(s=>document.querySelector(s).querySelector('b')?.textContent,sel('n5'))==='plain');
 await click('n5',12); await k(mod+'+b'); await blur();
 await click('n5',0); await page.evaluate(()=>pick(writingIn(),0)); await page.keyboard.type('My '); await k(mod+'+z'); st=await page.evaluate(()=>writingIn().textContent); ok('undo',st.startsWith('Groceries'),st); await k(mod+'+Shift+z'); await blur(); n=await part('n5'); ok('look moves with the words',JSON.stringify(n.look?.b)==='[[13,18]]',n);
 await click('n5',2); await page.evaluate(()=>pick(writingIn(),0,3)); await k(mod+'+b'); st=await page.evaluate(()=>writingIn().innerHTML); await k(mod+'+z'); await blur(); n=await part('n5'); ok('undo bold',n.look?.b?.length===1,[n,st]);
 // paste
 await click('n1',0); await page.evaluate(()=>{pick(writingIn(),5);const d=new DataTransfer();d.setData('text/plain','one\ntwo ');d.setData('text/html','<h1>one</h1>');writingIn().dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}); await blur(); n=await part('n1'); ok('paste is plain',n.text.startsWith('Ramenone\ntwo  place'),n);
 // link kept
 await click('n4',1); await page.keyboard.type('Q'); await blur(); n=await part('n4'); ok('link kept',n.text==='SQee https://www.example.com/a/long/page about sleep and light',n);
 // autosave
 await click('n3',10); await page.keyboard.type('ZZ'); await page.waitForTimeout(1100); ok('saved while writing',(await part('n3')).text.includes('ZZ')&&await page.evaluate(()=>localStorage.getItem(NOTES_KEY()).includes('ZZ')&&Boolean(writingIn())));
 // +
 const [ch]=await Promise.all([page.waitForEvent('filechooser',{timeout:3000}),page.click('.dock .plusBtn')]); await ch.setFiles(require('path').join(__dirname, '../public/icon-192.png')); await page.waitForTimeout(700); n=await part('n3'); ok('+ puts the picture in this note, at once',n.files===1&&await page.evaluate(()=>Boolean(document.querySelector('#note-n3 .noteFiles note-pic img'))),n);
ok('still writing',await page.evaluate(()=>Boolean(writingIn()))); await blur();
 // beside
 const bb=await page.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.right+6,r.top+r.height/2]},sel('n2')); await page.waitForTimeout(80); await page.mouse.click(...bb); await page.waitForTimeout(100); st=await page.evaluate(()=>{const b=writingIn();return b&&picked(b,boxRead(b))}); ok('beside: nearest',st&&st[0]>5,st);
 // to the box
 await page.click('#draft', { position: { x: 6, y: 20 } }); await page.waitForTimeout(200); st=await page.evaluate(()=>[view.noteAdd,document.querySelector('.contextChip')?.textContent,document.activeElement.id]); ok('box adds to it',st[0]==='n2'&&st[2]==='draft',st);await page.keyboard.type('and a strap'); await k('Enter'); await page.waitForTimeout(300); n=await part('n2'); ok('line added',n.lines?.[0]?.text==='And a strap',n);
 await page.evaluate(()=>{closeComposer();render();location.hash='#/notes'}); await page.waitForTimeout(400);
 await click('n2',2); await page.click('#draft', { position: { x: 6, y: 20 } }); await page.keyboard.type('bench 100x5'); await k('Enter'); await page.waitForTimeout(500); st=await page.evaluate(()=>[view.noteAdd,state.sessions.find(s=>s.date===todayIso())?.exercises.map(e=>e.name)]); ok('a set is still a set',!st[0]&&st[1]?.[0]==='Bench Press',st);
 await page.evaluate(()=>{closeComposer();render();location.hash='#/notes'}); await page.waitForTimeout(400);
 // new
 await page.evaluate(()=>document.querySelector('.noteNew .noteText').scrollIntoView({block:'center'})); await page.click('.noteNew .noteText'); await page.keyboard.type('Trip plan'); await k('Enter'); await page.keyboard.type('pack bags'); await page.evaluate(()=>pick(writingIn(),2)); await page.click('.dock [data-write="big"]'); await page.click('.dock .writeDone'); await page.waitForTimeout(300); st=await page.evaluate(()=>notes[0]); ok('new note, two lines, big first',st.text==='Trip plan\npack bags'&&JSON.stringify(st.look?.h)==='[[0,9]]',st);
 // from one note to the space beside another, and Done puts sure slips right
 await click('n4',1); { const at=await page.evaluate(s=>{const e=document.querySelector(s).closest('.noteFace').getBoundingClientRect(),t=document.querySelector(s).getBoundingClientRect();return [t.right+5,t.top+10]},sel('n2')); await page.mouse.click(...at); await page.waitForTimeout(250); st=await page.evaluate(()=>writingIn()?.dataset.id); ok('from one note to beside another',st==='n2',st); } await blur();
 await click('n4',1); await page.evaluate(()=>{const b=writingIn();pick(b,0,boxRead(b).text.length)}); await page.keyboard.type('i shoud buy teh milk'); await page.click('.dock .writeDone'); await page.waitForTimeout(250); n=await part('n4'); ok('Done puts sure slips right',n.text===await page.evaluate(()=>tidyNote('i shoud buy teh milk'))&&n.text!=='i shoud buy teh milk',n);
 // empty
 const c=await page.evaluate(()=>notes.length); await click('n1',2); await k(mod+'+a','Backspace'); await blur(); await page.waitForTimeout(200); st=await page.evaluate(()=>[notes.length,document.querySelector('.toast')?.textContent]); ok('emptied: gone with Undo',st[0]===c-1,st);
 // a tap anywhere puts the cursor where the browser finds the letter, and the words stay where they are
 for (const [id, fx, fy] of [['n2', 0.08, 0], ['n2', 0.45, 1], ['n3', 0.6, 0], ['n3', 0.4, 2], ['n5', 0.05, 1]]) { await blur(); await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center' }), sel(id)); await page.waitForTimeout(80); const spot = await page.evaluate(([s, fx, fy]) => { const box = document.querySelector(s), room = box.getBoundingClientRect(), x = room.left + room.width * fx, y = room.top + 23 * fy + 12, found = document.caretRangeFromPoint(x, y); return { x, y, top: room.top, want: spotOf(boxRead(box), found.startContainer, found.startOffset) }; }, [sel(id), fx, fy]); if (desk) await page.mouse.click(spot.x, spot.y); else await page.touchscreen.tap(spot.x, spot.y); await page.waitForTimeout(120); const now = await page.evaluate((s) => { const box = writingIn(); return box ? [picked(box, boxRead(box))[0], document.querySelector(s).getBoundingClientRect().top] : null; }, sel(id)); ok(`a tap in ${id}: cursor there, words still`, now && Math.abs(now[0] - spot.want) < 2 && Math.abs(now[1] - spot.top) < 1.5, [spot, now]); }
 if (!desk) { /* the keyboard, made up: only the row of buttons stands on it, and the line you write on is above */
  await page.evaluate(() => { const up = (tall) => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - tall }); visualViewport.dispatchEvent(new Event('resize')); }; window.padTo = up; up(336); }); await page.waitForTimeout(300);
  for (let line = 0; line < 4; line += 1) { await k('Enter'); await page.keyboard.type(`row ${line}`); } await page.waitForTimeout(200);
  st = await page.evaluate(() => { const dock = document.querySelector('.dock').getBoundingClientRect(); return [getSelection().getRangeAt(0).getClientRects()[0].bottom, dock.top, dock.bottom, dock.height]; }); ok('the row on the keyboard, the line above it', st[0] < st[1] && Math.abs(st[2] - 516) < 2 && st[3] < 60, st);
  await page.click('.dock .writeDone'); await page.evaluate(() => padTo(0)); await page.waitForTimeout(300); st = await page.evaluate(() => [document.querySelector('.dock').offsetHeight, document.documentElement.classList.contains('notePad')]); ok('the box is back', st[0] > 80 && !st[1], st);
 }
 await blur(); await page.evaluate(() => { scrollTo(0, 0); }); await page.click('.noteNew .noteText'); await page.keyboard.type('Half a thought'); await page.waitForTimeout(1000); await page.goto(`${process.env.BASE}/?again#/notes`); await page.waitForFunction(() => typeof notes !== 'undefined' && notes.some((one) => one.text === 'Half a thought'), null, { timeout: 9000 }).catch(() => {}); ok('closed in the middle of a new note: kept once', await page.evaluate(() => notes.filter((one) => one.text === 'Half a thought').length) === 1);
 ok('no errors',!page.errors.length,page.errors); await browser.close(); };
Promise.all([run(true), run(false)]).then(() => { console.log(fails ? `Write check: ${fails} problem(s)` : 'Write check passed: writing in a note works as in Notes, phone and computer.'); process.exit(fails ? 1 : 0); }, (error) => { console.log(`FAIL ${error.message.slice(0, 400)}`); process.exit(1); });
