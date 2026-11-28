// Culture-lesson prototypes: click through every structure (whole flow) at 390 and 1100px, light and dark, with and without a Chinese voice.
// Fails on console errors, horizontal overflow, tap targets under 44px (running-text words excepted), images that do not load / are not lazy,
// or a flow that cannot be completed. Prints the weight of the images each page actually used.
// Usage: BASE=http://localhost:8127 SHOTS=<dir> node tools/lab-culture/t_culture.js [0 1 2 3]   (0 = index)
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
const BASE=process.env.BASE||'http://localhost:8127',OUT=process.env.SHOTS||'';
const ROOT=path.resolve(__dirname,'..','..');
const STUB=()=>{const said=[];window.__said=said;const v={lang:'zh-CN',name:'stub',voiceURI:'stub'};
  Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],speak:u=>said.push(u.text),cancel:()=>{},onvoiceschanged:null},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}};
const NOV=()=>{Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak:()=>{},cancel:()=>{}},configurable:true})};
const RUNS=(process.env.ONE?[[390,false,true]]:[[390,false,true],[390,true,false],[1100,false,true],[1100,true,true]]);
const want=process.argv.slice(2).map(Number);let fail=0;
async function audit(p){return p.evaluate(()=>{const W=document.documentElement.clientWidth,ov=document.documentElement.scrollWidth-W;
  const vis=e=>{if(e.offsetParent===null&&getComputedStyle(e).position!=='fixed')return false;if(e.closest('[hidden],details:not([open]) > :not(summary),.wsheet:not(.open),.sheetwrap:not(.open),.wrap-s:not(.open)'))return false;return true};
  const small=[...document.querySelectorAll('button,a,[role=tab],input,select,summary,textarea')].filter(e=>{if(!vis(e))return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.width<43.5||r.height<43.5)})
   .map(e=>(e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height)+':'+(e.textContent||'').trim().slice(0,10));
  const imgs=[...document.querySelectorAll('img')].map(i=>({src:i.getAttribute('src'),lazy:i.loading==='lazy',alt:(i.alt||'').length>3,ok:i.complete&&i.naturalWidth>0,vis:i.getBoundingClientRect().width>0}));
  return{ov,small,imgs}})}
const DRIVERS={
 1:async(p,A)=>{await A('start');
   await p.click('#tbPy');await p.click('#tbPy');await p.click('#tbAr');await A('arabic-on');const arv=await p.$eval('.ck .ar',e=>getComputedStyle(e).display!=='none');if(!arv)throw new Error('global Arabic toggle did not show Arabic');await p.click('#tbAr');
   const hid=await p.$eval('.ck .ar',e=>getComputedStyle(e).display==='none');if(!hid)throw new Error('Arabic visible without toggle');
   await p.click('.w');await A('word-sheet');await p.click('[data-war]');await p.click('[data-wx]');
   await p.click('.ck .arb');const ao=await p.$eval('.ck',e=>e.classList.contains('ar-open'));if(!ao)throw new Error('per-chunk Arabic tap failed');
   let skipped=0,n=0;
   for(let part=0;part<5;part++){await p.click('#steps button:nth-child('+(part+1)+')');await p.waitForTimeout(150);
     for(let k=0;k<80;k++){const st=await p.evaluate(()=>window.__s1.state());
       if(st.shown>=st.total)break;
       if(n++%9===4&&await p.$eval('#bSkip',e=>!e.disabled)){await p.click('#bSkip');skipped++}
       else{await p.evaluate(()=>window.__lc.solve(document.querySelector('.beat:last-child')));await p.click('#bNext')}
       if(part===1&&k===5)await A('part-kor-image');
       await p.waitForTimeout(40)}
     await p.evaluate(()=>window.__lc.solve(document.querySelector('.beat:last-child')));await A('part'+part+'-end')}
   await p.click('#steps button:nth-child(6)');await p.waitForTimeout(200);
   await p.evaluate(()=>window.__lc.solve(document.getElementById('sx')));
   await p.evaluate(()=>window.__s1.solveTbl());await A('summary');
   for(let i=0;i<3;i++){await p.evaluate(i=>{const ta=document.getElementById('ta'+i);ta.value='朝鲜族和藏族都很尊敬长辈。不同的是，朝鲜族吃饭要先给老人盛。';},i);await p.evaluate(i=>document.querySelector('[data-wdone="'+i+'"]').click(),i)}
   await p.click('[data-say="0"]');
   await p.click('#tools .tb:first-child');await p.fill('.vq','朝');await A('vocab');await p.click('.vr:not([hidden]) .vh');await p.click('[data-close]');
   await p.click('#steps button:nth-child(1)');
   const d=await p.evaluate(()=>window.__lc.S.done);const miss=['p0','p1','p2','p3','p4','tbl','w0','w1','w2'].filter(k=>!d[k]);if(miss.length||!skipped)throw new Error('incomplete: missing '+miss.join(',')+' skipped '+skipped);return true},
 2:async(p,A)=>{await A('start');const cards=await p.evaluate(()=>window.__s2.cards());const map={};cards.forEach(c=>map[c.id]=c);
   await p.click('#tbAr');await p.click('#tbAr');
   await p.click('#chips button[data-g="0"]');await p.click('#chips button[data-g="1"]');await A('head-to-head');
   const two=await p.$eval('#mx',e=>e.classList.contains('two')&&e.children.length===3+6*3-0);const colsN=await p.$eval('#mx',e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);if(colsN!==3)throw new Error('head-to-head should show 2 columns, got '+(colsN-1));
   await p.click('#chips button[data-g="all"]');
   const place=async(viaDrag)=>{const id=await p.$eval('.dc',e=>e.dataset.id);const c=map[id];const sel=`.mc[data-gi="${c.gi}"][data-d="${c.d}"]`;
     if(!viaDrag){await p.click('.dc');await p.click(sel)}
     else{await p.$eval(sel,e=>e.scrollIntoView({block:'center'}));const bb=await p.$eval('.dc',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
       const vis=await p.$eval('.dc',e=>{const r=e.getBoundingClientRect();return r.top>0&&r.bottom<innerHeight});
       if(!vis){await p.$eval('.dc',e=>e.scrollIntoView({block:'center'}));await p.$eval(sel,e=>{});}
       const a=await p.$eval('.dc',e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
       const t=await p.$eval(sel,e=>{const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2,ok:r.top>0&&r.bottom<innerHeight}});
       if(!t.ok){/* target off-screen: the page is short enough on desktop; on a phone fall back to a tap path */await p.click('.dc');await p.click(sel);return}
       await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(a.x+14,a.y+14,{steps:3});await p.mouse.move(t.x,t.y,{steps:8});await p.mouse.up()}};
   for(let i=0;i<4;i++)await place(false);
   const before=await p.evaluate(()=>window.__s2.state().placed);for(let i=0;i<3;i++)await place(true);
   const after=await p.evaluate(()=>window.__s2.state().placed);if(after<=before)throw new Error('drag placement did not place a card');
   // a wrong placement twice gives the hint
   const id=await p.$eval('.dc',e=>e.dataset.id);const c=map[id];const wrong=cards.find(x=>x.gi!==c.gi);await p.click('.dc');
   await p.click(`.mc[data-gi="${wrong.gi}"][data-d="${c.d}"]`);await p.click(`.mc[data-gi="${wrong.gi}"][data-d="${c.d}"]`);await A('wrong-hint');
   await p.click('#flip');await A('flip');
   await p.click('#drop');
   const filled=await p.$('.mc.some,.mc.done');if(filled){await filled.click();await A('cell-detail');await p.click('[data-close]')}
   for(const k of Object.keys(map)){await p.evaluate(k=>{if(!window.__lc.S.placed[k])window.__s2.place(k)},k)}
   await p.waitForTimeout(200);await A('all-placed');
   const rem=await p.evaluate(()=>window.__s2.remaining());if(rem!==0)throw new Error('cards left: '+rem);
   // writing prompt for two dimensions
   for(const dim of ['dress','rite']){await p.click(`.rh[data-w="${dim}"]`);await p.click('#ws [data-f]');await p.fill('#wta','朝鲜族和满族都有自己的传统服饰。不同的是，朝鲜族喜爱白色。');await p.click('#wd');await A('writer-'+dim);await p.click('[data-close]')}
   await p.click('#aT');await A('table');await p.click('[data-close]');
   await p.click('#aV');await p.fill('.vq','族');await p.click('.vr:not([hidden]) .vh');await A('vocab');await p.click('[data-close]');
   await p.click('#aE');for(let i=0;i<14;i++){await p.evaluate(()=>window.__lc.solve(document.getElementById('wb')));if(i===2)await A('exercise');await p.click('#exx')}await p.click('[data-close]');
   const d=await p.evaluate(()=>window.__lc.S.done);return d['all0123']&&d.wdress&&d.write&&Array.from({length:14},(_,i)=>d['ex'+i]).every(Boolean)},
 3:async(p,A)=>{await A('start');
   await p.click('.role button[data-r="reporter"]');await p.click('.role button[data-r="guide"]');
   // task 1: four rounds, guess wrong once in the first round to reveal the next clue
   let wrongOnce=false;
   for(let r=0;r<4;r++){const gi=await p.evaluate(()=>window.__s3.clue());
     if(!wrongOnce){const bad=(gi+1)%4;await p.click(`#gc button[data-g="${bad}"]`);wrongOnce=true;const dis=await p.$eval(`#gc button[data-g="${bad}"]`,e=>e.disabled);if(!dis)throw new Error('wrong guess should disable the button')}
     if(r===0)await A('clues');await p.click(`#gc button[data-g="${gi}"]`);await A('round'+r);await p.click('#nx')}
   // task 2: eight images
   await p.click('#path .stg:nth-child(2)');
   for(let i=0;i<8;i++){const info=await p.evaluate(()=>{const src=document.querySelector('#imh img').getAttribute('src');const im=LC.D.images.find(x=>x.file===src);return{g:LC.D.groups.findIndex(g=>g.zh===im.group),a:im.dim}});
     if(i===0)await A('image-round');await p.click(`#ga button[data-g="${info.g}"]`);await p.click(`#gb button[data-a="${info.a}"]`);await p.click('#nx')}
   // task 3: two festival scenes
   await p.click('#path .stg:nth-child(3)');
   for(const g of [0,3]){await p.click(`#gp button[data-g="${g}"]`);
     if(g===3){await p.click('.sensbtn').catch(()=>{})}
     await p.evaluate(()=>window.__lc.solve(document.getElementById('q1')));await p.waitForTimeout(100);await p.evaluate(()=>window.__lc.solve(document.getElementById('q2')));await A('scene'+g);await p.click('#play');await p.click('#said')}
   // task 4: eight rules + the sorting question
   await p.click('#path .stg:nth-child(4)');
   for(let i=0;i<8;i++){await p.evaluate(()=>window.__lc.solve(document.querySelector('.card .q')));if(i===0)await A('rule');await p.click('#nx')}
   await p.evaluate(()=>window.__lc.solve(document.getElementById('x')));await A('sort');
   // task 5: oral presentation
   await p.click('#path .stg:nth-child(5)');await p.click('#gp button[data-g="0"]');await p.click('#fr button');await p.click('#wd button');
   await p.fill('#ta','朝鲜族是白衣民族的一个民族。他们的传统服饰是则高利和契码。他们喜欢吃辣白菜和打糕。他们的节日叫岁首节。');await A('presentation');await p.click('#sayb');await p.click('#fin');await p.waitForTimeout(200);
   await p.click('#tools .tb:first-child');await p.click('.vq');await A('vocab');await p.click('[data-close]');
   await A('cert');
   return await p.evaluate(()=>window.__s3.done().every(Boolean)&&!!document.querySelector('#cert[data-complete="1"]'))}};
(async()=>{const b=await chromium.launch();
 if(!want.length||want.includes(0))for(const [vw,dark] of [[390,false],[390,true],[1100,false]]){const p=await b.newPage({viewport:{width:vw,height:844},colorScheme:dark?'dark':'light'});const errs=[];
   p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(BASE+'/lab-culture/index.html');await p.waitForTimeout(500);
   const a=await audit(p),n=await p.$$eval('a.c',x=>x.length);if(OUT&&vw===390&&!dark)await p.screenshot({path:OUT+'/index-390.png',fullPage:true});
   const ok=!errs.length&&a.ov<=1&&!a.small.length&&n===3;if(!ok)fail++;console.log((ok?'ok  ':'FAIL')+' index-'+vw+(dark?'-dark':'-light')+' links '+n+' ov '+a.ov+' small '+JSON.stringify(a.small)+' errs '+JSON.stringify(errs));await p.close()}
 for(const n of [1,2,3]){if(want.length&&!want.includes(n))continue;
  const used={};
  for(const [vw,dark,voice] of RUNS){const tag='s'+n+'-'+vw+(dark?'-dark':'-light')+(voice?'':'-novoice');
   const p=await b.newPage({viewport:{width:vw,height:844},colorScheme:dark?'dark':'light'});const errs=[];
   p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
   await p.addInitScript(voice?STUB:NOV);
   const res=await p.goto(BASE+'/lab-culture/structure-'+n+'.html');if(!res||!res.ok()){console.log('FAIL load',tag);fail++;continue}
   await p.waitForTimeout(700);let ov=0;const small=new Set(),imgBad=new Set(),imgSrc=new Set();let lazyBad=0;
   const A=async(name)=>{await p.waitForTimeout(60);
     // scroll every image into view so lazy ones load, then audit
     await p.evaluate(async()=>{const vis=[...document.querySelectorAll('img')].filter(i=>i.getBoundingClientRect().width>0);for(const i of vis){i.scrollIntoView({block:'nearest'});for(let k=0;k<30&&!(i.complete&&i.naturalWidth>0);k++)await new Promise(r=>setTimeout(r,50))}});
     const a=await audit(p);ov=Math.max(ov,a.ov);a.small.forEach(s=>small.add(s));
     a.imgs.forEach(i=>{imgSrc.add(i.src);if(!i.lazy)lazyBad++;if(!i.alt)imgBad.add('noalt:'+i.src);if(i.vis&&!i.ok)imgBad.add('notloaded:'+i.src)});
     if(OUT&&vw===390&&!dark)await p.screenshot({path:OUT+'/'+tag+'-'+name+'.png',fullPage:/start|end|summary|all-placed|cert|table/.test(name)})};
   let complete=false;try{complete=await DRIVERS[n](p,A)}catch(e){errs.push('driver: '+e.message.split('\n').slice(0,3).join(' '))}
   imgSrc.forEach(s=>used[s]=1);
   const ok=!errs.length&&ov<=1&&!small.size&&!imgBad.size&&!lazyBad&&complete;if(!ok)fail++;
   console.log((ok?'ok  ':'FAIL')+' '+tag+' complete '+complete+' ov '+ov+' small '+JSON.stringify([...small].slice(0,5))+' imgBad '+JSON.stringify([...imgBad].slice(0,3))+' nonLazy '+lazyBad+' errs '+JSON.stringify(errs.slice(0,3)));
   await p.close()}
  let kb=0;Object.keys(used).forEach(s=>{const f=path.join(ROOT,'lab-culture',s);if(fs.existsSync(f))kb+=fs.statSync(f).size/1024});
  console.log('   structure-'+n+': '+Object.keys(used).length+' distinct images used, '+Math.round(kb)+' KB in total')}
 await b.close();console.log(fail?fail+' FAILURE(S)':'ALL PASSED');process.exit(fail?1:0)})();
