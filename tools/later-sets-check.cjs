// Train together: a friend's sets logged after yours join the lift you have, only the new ones; Undo and Remove leave
// your own sets alone; the same on a friend's page, any day. Use: sh tools/with-server.sh node tools/later-sets-check.cjs
const { chromium } = require('playwright');
const ok=(n,c,x='')=>{console.log((c?'ok  ':'FAIL')+' '+n+' '+x); if(!c) process.exitCode=1;};
(async()=>{
 const b=await chromium.launch();
 const today=new Date().toLocaleDateString('sv',{timeZone:'Europe/Stockholm'});
 const S=(kg,reps,w)=>({kg,reps,...(w?{warmup:true}:{})});
 const run=async(mine,theirs,fn,shot,admin=true)=>{
  const social={me:{name:'Test',handle:'a'.repeat(16),shares:{}},plans:[{date:today,kind:'Push',by:'me',muscles:[],members:[{me:true,going:'yes'},{handle:'b'.repeat(16),name:'Friend',going:'yes'}]}],friends:[{handle:'b'.repeat(16),name:'Friend',shares:{recovery:true,strength:true,workouts:true},body:{kg:75,sex:'male',cm:180,exact:true},sessions:[{date:today,exercises:theirs}],tops:[]}]};
  const state={version:1,deviceId:'t',name:'Test',started:true,sessions:mine.length?[{date:today,exercises:mine}]:[],bests:{},log:[],body:{kg:90,sex:'male',cm:185,age:30}};
  const p=await b.newPage({viewport:{width:393,height:852},deviceScaleFactor:shot?2:1,timezoneId:'Europe/Stockholm'});
  p.on('pageerror',e=>ok('page error',false,e.message));
  await p.addInitScript(s=>{localStorage.setItem('exodia.v1',s);localStorage.setItem('exodia.highlightsSeen','x');},JSON.stringify(state));
  await p.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(r.request().url().includes('friends')||r.request().url().includes('together')?social:{admin,launched:['friends'],cursor:1,sessions:[],meta:null})}));
  await p.goto(process.env.BASE+'/#/');await p.waitForTimeout(1000);
  const go=async()=>{await p.evaluate(s=>{keepSocial(s);view.social=s;location.hash='#/together';render();},social);await p.waitForTimeout(700);};
  const sets=()=>p.evaluate(()=>sessionFor(todayIso()).exercises.map(e=>[e.name,e.sets.map(s=>[Number(s.kg),Number(s.reps),s.sec?Number(s.sec):0,!!s.copied,!!s.warmup])]));
  await go(); await fn({p,go,sets,social,plus:n=>p.locator(`.tgAdd[data-lift="${n}"]`),all:p.locator('.tgLogged .tgCopyAll')}); await p.close(); };
 const M=(name,sets)=>({name,sets:sets.map(([kg,reps,w])=>({kg:String(kg),reps:String(reps),edited:true,...(w?{warmup:true}:{})}))});
 const T=(name,sets)=>({name,sets:sets.map(a=>S(...a))});
 await run([M('Bench Press',[[80,5],[85,5]])],[T('Bench Press',[[100,5],[100,5],[105,3],[110,2]])],async({p,go,sets,plus})=>{
  ok('+ shown when friend has more',await plus('Bench Press').count()===1);
  await p.locator('.tgLogged').scrollIntoViewIfNeeded(); 
  await plus('Bench Press').click(); await p.waitForTimeout(900);
  const s=await sets(); ok('own kept, 2 added',JSON.stringify(s)===JSON.stringify([['Bench Press',[[80,5,0,false,false],[85,5,0,false,false],[105,3,0,true,false],[110,2,0,true,false]]]]),JSON.stringify(s));
  
  ok('lift in view',await p.evaluate(()=>{const r=document.querySelector('.exercise.fromFriend').getBoundingClientRect();return r.top>40&&r.top<600;}));
  await go(); ok('tick afterwards',await plus('Bench Press').count()===0);
 },1);
 await run([],[T('Bench Press',[[60,5,1],[100,5]]),T('Plank',[])],async({p,go,sets,social,plus,all})=>{
  await plus('Bench Press').click(); await p.waitForTimeout(600);
  await p.evaluate(()=>{for(const e of sessionFor(todayIso()).exercises){delete e.from;for(const s of e.sets){delete s.copied;delete s.warmup;}}save();});
  await go(); ok('equal: tick',await plus('Bench Press').count()===0);
  social.friends[0].sessions[0].exercises[0].sets.push(S(110,3)); await go();
  ok('friend adds a set after, own numbers typed: +',await plus('Bench Press').count()===1);
  await plus('Bench Press').click(); await p.waitForTimeout(600); let s=await sets(); ok('3 sets',s[0][1].length===3&&s[0][1][2][0]===110,JSON.stringify(s));
  ok('Undo is there',await p.locator('[data-action="undo-change"],[data-action="undo-toast"]').count()>0,await p.evaluate(()=>[...document.querySelectorAll('[data-action*=undo]')].map(e=>e.dataset.action+':'+e.textContent).join()));await p.locator('[data-action*=undo]').first().click(); await p.waitForTimeout(400); s=await sets(); ok('Undo gives 2',s[0][1].length===2,JSON.stringify(s));
 });
 await run([M('Bench Press',[[80,5],[85,5],[90,5]])],[T('Bench Press',[[60,5,1],[100,5],[100,5],[100,5]])],async({plus})=>ok('their warm-up is not offered',await plus('Bench Press').count()===0));
 await run([M('Bench Press',[[80,5]])],[T('Bench Press',[[100,5],[100,5]]),{name:'Plank',sets:[{kg:0,reps:1,sec:60}]}],async({p,sets,all})=>{await all.click({clickCount:2,delay:20});await p.waitForTimeout(900);const s=await sets();ok('Copy all, double tap: once',s[0][1].length===2&&s[1][1].length===1&&s[1][1][0][2]===60,JSON.stringify(s));});
 await run([M('Bench Press',[[80,5]])],[T('Bench Press',[[100,5],[100,5]])],async({p,sets,plus})=>{await plus('Bench Press').click();await p.waitForTimeout(900);await p.locator('.fromDel').click();await p.waitForTimeout(700);const s=await sets();ok('Remove takes only theirs',JSON.stringify(s)==='[["Bench Press",[[80,5,0,false,false]]]]',JSON.stringify(s));});
 await run([M('Bench Press',[[80,5]])],[T('Bench Press',[[100,5],[100,5]])],async({plus})=>ok('everyone has it',await plus('Bench Press').count()===1),0,false);
 // A friend's page, no plan together: today and an older day, a new lift and one you already have.
 await run([M('Bench Press',[[80,5]])],[T('Bench Press',[[100,5],[100,5]])],async({p,sets,social})=>{
  social.plans=[]; const old=new Date(Date.now()-3*864e5).toISOString().slice(0,10);
  social.friends[0].sessions.push({date:old,exercises:[T('Bench Press',[[90,8],[90,8],[95,6]]),T('Squat',[[140,5]])]});
  const page=async()=>{await p.evaluate(s=>{keepSocial(s);view.social=s;location.hash='#/friend/'+s.friends[0].handle;render();},social);await p.waitForTimeout(700);};
  const plus=(from,name)=>p.locator(`.tgAdd[data-from="${from}"][data-lift="${name}"]`);
  await page(); if(process.env.SHOT){await plus(old,'Squat').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOT});}
  ok('friend page: + on both days',await plus(today,'Bench Press').count()===1&&await plus(old,'Bench Press').count()===1&&await plus(old,'Squat').count()===1);
  await plus(today,'Bench Press').click();await p.waitForTimeout(900);
  let s=await sets();ok('friend page today: one set added',s[0][1].length===2&&s[0][1][0][0]===80&&s[0][1][1][0]===100,JSON.stringify(s));
  await page();await plus(old,'Bench Press').click();await p.waitForTimeout(900);
  s=await sets();ok('older day: only the missing one',s[0][1].length===3&&s[0][1][2][0]===95,JSON.stringify(s));
  await page();await plus(old,'Squat').click();await p.waitForTimeout(900);
  s=await sets();ok('older day: new lift',s.length===2&&s[1][1].length===1,JSON.stringify(s));
  await page();ok('ticks when you have it all',await p.locator('.fxDayCards .tgAdd').count()===0);
 },1,false);
 await b.close();
})();
