/* Shared engine of the culture-lesson prototypes (lesson 5 中国民族概述).
   Chinese is the working language; Arabic is an on-demand layer (one global toggle + per-chunk and per-word taps).
   Provides: data, state, speech, XP, word sheet, chunk renderer, images, six exercise types, vocabulary list, drag-or-tap helper. */
var DATA=/*DATA*/;
var LC=(function(){
'use strict';
var D=DATA,KEY=window.PAGE_KEY||'labc',S={xp:0,done:{},py:true,ar:false,pos:0,w:{}};
try{var raw=localStorage.getItem(KEY);if(raw){var o=JSON.parse(raw);for(var k in o)S[k]=o[k]}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function $(s,r){return(r||document).querySelector(s)}
function $$(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function ev(n,d){document.dispatchEvent(new CustomEvent(n,{detail:d}))}
/* ---------- theme, toast ---------- */
try{var th=localStorage.getItem('labc-theme');if(th)document.documentElement.dataset.theme=th}catch(e){}
function theme(){var h=document.documentElement,dark=h.dataset.theme?h.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
  h.dataset.theme=dark?'light':'dark';try{localStorage.setItem('labc-theme',h.dataset.theme)}catch(e){}}
var tt=0;function toast(m){var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.setAttribute('role','status');document.body.appendChild(t)}
  t.textContent=m;t.className='show';clearTimeout(tt);tt=setTimeout(function(){t.className=''},2800)}
/* ---------- speech (zh-CN) with an honest fallback ---------- */
var voice=null,warned=false;
function pick(){if(!('speechSynthesis' in window))return;var vs=speechSynthesis.getVoices();
  voice=vs.filter(function(v){return/^zh[-_]CN/i.test(v.lang)})[0]||vs.filter(function(v){return/^zh/i.test(v.lang)&&!/HK|TW/i.test(v.lang)})[0]||null}
if('speechSynthesis' in window){pick();speechSynthesis.onvoiceschanged=pick}
function say(t,slow){if(!('speechSynthesis' in window)||!voice){if(!warned){warned=true;toast('这台设备没有中文语音。请在系统设置的“文字转语音”里安装中文语音；现在先看拼音吧。')}return false}
  speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.voice=voice;u.rate=slow?.6:.85;speechSynthesis.speak(u);return true}
/* ---------- XP (same values as the site: +10 per correct answer, one level per 100) ---------- */
function xp(n,el){S.xp+=n;save();ev('xp',{n:n,total:S.xp});
  if(el&&!reduce&&el.getBoundingClientRect){var r=el.getBoundingClientRect(),f=document.createElement('span');f.className='xpfly';f.textContent='+'+n;
    f.style.left=Math.min(innerWidth-50,Math.max(8,r.left+r.width/2-16))+'px';f.style.top=Math.max(8,r.top-6)+'px';document.body.appendChild(f);setTimeout(function(){f.remove()},900)}}
function mark(id){if(!S.done[id]){S.done[id]=1;save();ev('done',id)}}
/* ---------- toolbar: pinyin toggle, Arabic toggle, XP, theme ---------- */
function toolbar(el,xpEl){
  if(xpEl)xpEl.innerHTML='<span class="xpb" id="xpb" aria-live="polite"></span>';
  el.innerHTML='<button class="tb" id="tbPy" aria-pressed="true" aria-label="拼音">拼音</button><button class="tb" id="tbAr" aria-pressed="false" aria-label="阿拉伯语翻译">عربي</button>'+
   (xpEl?'':'<span class="xpb" id="xpb" aria-live="polite"></span>')+'<button class="tb ic" id="tbTh" aria-label="深色/浅色"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></button>';
  function apply(){document.body.classList.toggle('py-off',!S.py);document.body.classList.toggle('ar-on',!!S.ar);$('#tbPy').setAttribute('aria-pressed',String(S.py));$('#tbAr').setAttribute('aria-pressed',String(S.ar));
    $('#xpb').textContent=S.xp+' XP';$('#xpb').title='第'+(Math.floor(S.xp/100)+1)+'级'}
  $('#tbPy').onclick=function(){S.py=!S.py;save();apply()};$('#tbAr').onclick=function(){S.ar=!S.ar;save();apply();ev('archange')};$('#tbTh').onclick=theme;
  document.addEventListener('xp',apply);apply()}
/* ---------- tokens, chunks, word sheet ---------- */
function tokens(t){var out=[];
  t.forEach(function(x){if(x.length===1){if(out.length)out[out.length-1]+='<span class="pn">'+esc(x[0])+'</span>';else out.push('<span class="pn">'+esc(x[0])+'</span>');return}
    out.push('<span class="w" data-z="'+esc(x[0])+'" data-p="'+esc(x[1])+'" data-a="'+esc(x[2]||'')+'" data-g="'+esc(x[3]||'')+'"><span class="py">'+esc(x[1])+'</span><span class="zh" lang="zh-CN">'+esc(x[0])+'</span></span>')});
  return'<div class="zhl" dir="ltr">'+out.map(function(h){return'<span class="tg">'+h+'</span>'}).join('')+'</div>'}
function chunk(c,o){o=o||{};
  return'<div class="ck'+(o.cls?' '+o.cls:'')+'">'+(c.l?'<div class="cl">'+esc(c.l)+'</div>':'')+tokens(c.t)+
   '<div class="ckt"><button class="say" data-say="'+esc(c.zh)+'" aria-label="朗读">'+ICSAY+'</button><button class="arb" aria-expanded="false" aria-label="阿拉伯语翻译">عربي</button></div>'+
   '<div class="ar" dir="rtl" lang="ar">'+esc(c.ar)+'</div></div>'}
var ICSAY='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
var lastW=null,sheet=null;
function wsheet(){if(sheet)return sheet;sheet=document.createElement('div');sheet.id='wsheet';sheet.className='wsheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-label','词义');
  sheet.innerHTML='<div class="wb"><div class="wh"><span class="wz han" lang="zh-CN"></span><span class="wp"></span></div><div class="wg"></div><div class="wa" dir="rtl" lang="ar" hidden></div>'+
   '<div class="wr"><button class="wbtn" data-wsay>朗读</button><button class="wbtn" data-war>عربي</button><button class="wbtn" data-wx>关闭</button></div></div>';
  document.body.appendChild(sheet);
  sheet.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-wx'))closeW();if(b.hasAttribute('data-wsay'))say($('.wz',sheet).textContent,true);
    if(b.hasAttribute('data-war')){var a=$('.wa',sheet);a.hidden=!a.hidden}});return sheet}
function openW(w){var s=wsheet(),z=w.dataset.z,same=lastW===w&&s.classList.contains('open');
  if(same){var a=$('.wa',s);a.hidden=false;if(!a.textContent)a.textContent='（暂无阿拉伯语释义）';return}
  lastW=w;$('.wz',s).textContent=z;$('.wp',s).textContent=w.dataset.p;
  var g=w.dataset.g;$('.wg',s).innerHTML=g?'<span class="k">中文：</span><span class="han" lang="zh-CN" dir="ltr">'+esc(g)+'</span>':'<span class="mut">暂无中文释义。再点一下这个词，看阿拉伯语。</span>';
  var a=$('.wa',s);a.textContent=w.dataset.a||'';a.hidden=!S.ar;if(S.ar&&!a.textContent)a.hidden=true;
  s.classList.add('open');say(z,true)}
function closeW(){if(sheet)sheet.classList.remove('open');lastW=null}
document.addEventListener('click',function(e){
  var w=e.target.closest('.w');if(w){openW(w);return}
  var sb=e.target.closest('.say');if(sb&&sb.dataset.say){say(sb.dataset.say);return}
  var ab=e.target.closest('.arb');if(ab){var ck=ab.closest('.ck'),open=ck.classList.toggle('ar-open');ab.setAttribute('aria-expanded',String(open));return}
  if(sheet&&sheet.classList.contains('open')&&!e.target.closest('#wsheet'))closeW()});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeW()});
/* ---------- images (only the lesson's own PPTX images; lazy; sensitive ones behind a tap) ---------- */
var IM={};D.images.forEach(function(i){IM[i.id]=i});
var SENS={'tib-thangka':'佛像唐卡'};
function img(id,o){o=o||{};var i=IM[id];if(!i)return'';
  var tag='<img src="'+i.file+'" width="'+i.w+'" height="'+i.h+'" alt="'+esc(i.alt)+'" loading="lazy" decoding="async">';
  var cap=o.nocap?'':'<figcaption>'+(o.cap===false?'':esc(o.cap||i.cap))+(o.src===false?'':'<small>'+esc(i.note)+'</small>')+'</figcaption>';
  if(SENS[id]&&!o.open)tag='<div class="sens"><div class="sensb">'+tag+'</div><button class="sensbtn" aria-label="显示图片">点击查看（'+SENS[id]+'）</button></div>';
  return'<figure class="im'+(o.cls?' '+o.cls:'')+'" data-im="'+id+'">'+tag+cap+'</figure>'}
document.addEventListener('click',function(e){var b=e.target.closest('.sensbtn');if(b){var s=b.closest('.sens');s.classList.add('on');b.remove()}});
/* ---------- exercises: mcq, tf, cloze, match, cls (sort), order. Each returns an element; done(ok) fires once. ---------- */
var solvers=new WeakMap();
function box(cls,qhtml){var el=document.createElement('div');el.className='q '+cls;el.innerHTML='<div class="qp">'+qhtml+'</div>';return el}
function fin(el,ok,done,msg){if(el.dataset.done)return;el.dataset.done='1';el.classList.add('done',ok?'is-ok':'is-bad');
  var w=document.createElement('div');w.className='qwhy';w.setAttribute('role','status');w.innerHTML='<b>'+(ok?'答对了':'再想想')+'</b>'+(msg?' · '+msg:'');el.appendChild(w);done&&done(ok)}
function mcq(o,done){var el=box('q-mcq',o.qt?tokens(o.qt):'<span class="han" lang="zh-CN">'+esc(o.q)+'</span>');var wrap=document.createElement('div');wrap.className='qopts';
  var ord=shuffle(o.o.map(function(t,i){return{t:t,ok:i===o.a}}));if(o.fixed)ord=o.o.map(function(t,i){return{t:t,ok:i===o.a}});
  ord.forEach(function(x){var b=document.createElement('button');b.className='qo';b.innerHTML='<span class="han" lang="zh-CN">'+esc(x.t)+'</span>';b.onclick=function(){if(el.dataset.done)return;
    $$('.qo',wrap).forEach(function(y,i){y.disabled=true;if(ord[i].ok)y.classList.add('ok')});if(!x.ok)b.classList.add('bad');if(x.ok)xp(10,b);fin(el,x.ok,done,o.zwhy||'')};wrap.appendChild(b)});
  el.appendChild(wrap);solvers.set(el,function(){$$('.qo',wrap).forEach(function(b,i){if(ord[i].ok)b.click()})});return el}
function tf(o,done){return mcq({q:o.q,qt:o.qt,o:['对','错'],a:o.a?0:1,fixed:1,zwhy:o.zwhy},done)}
function cloze(o,done){var parts=o.q.split('___'),el=box('q-cloze','');var slots=[],bank=o.bank.slice(),ans=o.a;var sent=document.createElement('div');sent.className='qsent';sent.dir='ltr';
  parts.forEach(function(p,i){var s=document.createElement('span');s.className='han';s.lang='zh-CN';s.textContent=p;sent.appendChild(s);if(i<parts.length-1){var b=document.createElement('button');b.className='blank';b.setAttribute('aria-label','空格 '+(i+1));slots.push({b:b,v:''});sent.appendChild(b)}});
  var pool=document.createElement('div');pool.className='qopts qrow';var sel=0;
  function upd(){slots.forEach(function(s,i){s.b.textContent=s.v||'＿＿';s.b.classList.toggle('cur',i===sel&&!el.dataset.done)})}
  slots.forEach(function(s,i){s.b.onclick=function(){if(el.dataset.done)return;if(s.v){var c=$$('.qo',pool).filter(function(x){return x.dataset.t===s.v})[0];if(c)c.disabled=false;s.v=''}sel=i;upd()}});
  shuffle(bank).forEach(function(t){var b=document.createElement('button');b.className='qo';b.dataset.t=t;b.innerHTML='<span class="han" lang="zh-CN">'+esc(t)+'</span>';b.onclick=function(){if(el.dataset.done)return;
    var s=slots.filter(function(x){return!x.v})[0];if(!s)return;s.v=t;b.disabled=true;sel=slots.indexOf(s);var nx=slots.filter(function(x){return!x.v})[0];if(nx)sel=slots.indexOf(nx);upd()};pool.appendChild(b)});
  var chk=document.createElement('button');chk.className='btn pri';chk.textContent='检查';chk.onclick=function(){if(el.dataset.done||slots.some(function(s){return!s.v}))return;
    var ok=slots.every(function(s,i){return s.v===ans[i]});if(ok)xp(10,chk);slots.forEach(function(s,i){s.b.classList.add(s.v===ans[i]?'ok':'bad')});fin(el,ok,done,ok?'':'答案：'+ans.join('、'))};
  el.appendChild(sent);el.appendChild(pool);el.appendChild(chk);upd();
  solvers.set(el,function(){slots.forEach(function(s,i){if(s.v){var c=$$('.qo',pool).filter(function(x){return x.dataset.t===s.v})[0];c&&(c.disabled=false);s.v=''}});ans.forEach(function(a,i){var c=$$('.qo',pool).filter(function(x){return x.dataset.t===a&&!x.disabled})[0];c&&c.click()});chk.click()});return el}
function match(o,done){var el=box('q-match','<span class="han" lang="zh-CN">'+esc(o.q)+'</span>'),g=document.createElement('div');g.className='qmg';var Lc=document.createElement('div'),Rc=document.createElement('div'),sel=null,left=o.p.length,miss=0;Lc.className='qcol';Rc.className='qcol';
  shuffle(o.p).forEach(function(p){var b=document.createElement('button');b.className='qm';b.dataset.k=p[0];b.innerHTML='<span class="han" lang="zh-CN">'+esc(p[0])+'</span>';Lc.appendChild(b)});
  shuffle(o.p).forEach(function(p){var b=document.createElement('button');b.className='qm';b.dataset.k=p[0];b.innerHTML='<span class="han" lang="zh-CN">'+esc(p[1])+'</span>';Rc.appendChild(b)});
  function on(b,side){if(b.disabled)return;if(!sel||sel.side===side){if(sel)sel.b.classList.remove('sel');sel={b:b,side:side};b.classList.add('sel');return}
    if(sel.b.dataset.k===b.dataset.k){[sel.b,b].forEach(function(x){x.classList.remove('sel');x.classList.add('ok');x.disabled=true});xp(5,b);left--;sel=null;if(!left)fin(el,miss<2,done,'')}
    else{miss++;var a=sel.b;a.classList.remove('sel');[a,b].forEach(function(x){x.classList.add('bad');setTimeout(function(){x.classList.remove('bad')},450)});sel=null}}
  $$('.qm',Lc).forEach(function(b){b.onclick=function(){on(b,'L')}});$$('.qm',Rc).forEach(function(b){b.onclick=function(){on(b,'R')}});
  g.appendChild(Lc);g.appendChild(Rc);el.appendChild(g);
  solvers.set(el,function(){$$('.qm',Lc).forEach(function(b){if(b.disabled)return;b.click();$$('.qm',Rc).filter(function(x){return x.dataset.k===b.dataset.k})[0].click()})});return el}
/* sort: tap an item, then tap its category (or drag it there) */
function cls(o,done){var el=box('q-cls','<span class="han" lang="zh-CN">'+esc(o.q)+'</span>');var cats=document.createElement('div');cats.className='qcats';var pool=document.createElement('div');pool.className='qpool';var sel=null,left=o.items.length,miss=0;
  o.cats.forEach(function(c,i){var d=document.createElement('button');d.className='qcat';d.dataset.i=i;d.innerHTML='<b class="han" lang="zh-CN">'+esc(c)+'</b><span class="got"></span>';cats.appendChild(d)});
  shuffle(o.items).forEach(function(it){var b=document.createElement('button');b.className='qi';b.dataset.c=it[1];b.innerHTML='<span class="han" lang="zh-CN">'+esc(it[0])+'</span>';pool.appendChild(b)});
  function put(item,cat){if(+item.dataset.c===+cat.dataset.i){cat.querySelector('.got').appendChild(item);item.disabled=true;item.classList.add('ok');xp(5,cat);left--;if(!left)fin(el,miss<3,done,'')}else{miss++;item.classList.add('bad');cat.classList.add('bad');setTimeout(function(){item.classList.remove('bad');cat.classList.remove('bad')},450)}if(sel){sel.classList.remove('sel');sel=null}}
  pool.addEventListener('click',function(e){var b=e.target.closest('.qi');if(!b||b.disabled)return;if(sel)sel.classList.remove('sel');sel=b;b.classList.add('sel')});
  cats.addEventListener('click',function(e){var c=e.target.closest('.qcat');if(c&&sel)put(sel,c)});
  dnd(pool,'.qi',cats,'.qcat',function(item,cat){put(item,cat)});
  el.appendChild(pool);el.appendChild(cats);
  solvers.set(el,function(){$$('.qi',pool).forEach(function(b){if(b.disabled)return;put(b,$$('.qcat',cats)[+b.dataset.c])})});return el}
function order(o,done){var el=box('q-order','<span class="han" lang="zh-CN">'+esc(o.q)+'</span>'),ans=document.createElement('div'),pool=document.createElement('div');ans.className='qans';pool.className='qpool';
  var items=o.items.map(function(t,i){return{t:t,i:i}}),sh=shuffle(items);if(sh.length>1&&sh.every(function(x,i){return x.i===i}))sh.push(sh.shift());
  function check(){if($$('.qi',pool).length)return;var got=$$('.qi',ans).map(function(b){return+b.dataset.i}),ok=got.every(function(v,i){return v===i});
    if(ok){xp(10,ans);fin(el,true,done,'')}else{el.classList.add('shake');setTimeout(function(){el.classList.remove('shake');$$('.qi',ans).forEach(function(b){pool.appendChild(b)})},500);toast('顺序不对，再试一次')}}
  sh.forEach(function(x){var b=document.createElement('button');b.className='qi wide';b.dataset.i=x.i;b.innerHTML='<span class="han" lang="zh-CN">'+esc(x.t)+'</span>';b.onclick=function(){if(el.dataset.done)return;(b.parentNode===pool?ans:pool).appendChild(b);check()};pool.appendChild(b)});
  el.appendChild(ans);el.appendChild(pool);
  solvers.set(el,function(){$$('.qi',ans).forEach(function(b){pool.appendChild(b)});o.items.forEach(function(t,i){var b=$$('.qi',pool).filter(function(x){return+x.dataset.i===i})[0];b&&b.click()})});return el}
function exercise(p,done){return({mcq:mcq,tf:function(o,d){return tf({q:o.q,qt:o.qt,a:o.a,zwhy:''},d)},cloze:cloze,match:match,cls:cls,order:order})[p.t](p,done)}
function solve(root){var l=$$('.q',root||document);if(root&&root.classList&&root.classList.contains('q'))l.unshift(root);l.forEach(function(el){if(!el.dataset.done&&solvers.get(el)&&el.offsetParent!==null)solvers.get(el)()})}
/* ---------- drag OR tap: pointer drag from items to targets; plain clicks keep working (tap-select then tap-target) ---------- */
function dnd(scope,itemSel,tscope,tSel,onDrop){var drag=null;
  scope.addEventListener('pointerdown',function(e){var it=e.target.closest(itemSel);if(!it||it.disabled||e.button>0)return;drag={it:it,x:e.clientX,y:e.clientY,on:false,ghost:null,pid:e.pointerId}});
  addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.pid)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.on&&Math.hypot(dx,dy)>10){drag.on=true;var g=drag.it.cloneNode(true);g.className='dndghost '+drag.it.className;g.style.width=drag.it.getBoundingClientRect().width+'px';document.body.appendChild(g);drag.ghost=g;drag.it.classList.add('dragging')}
    if(drag.on){drag.ghost.style.left=(e.clientX-20)+'px';drag.ghost.style.top=(e.clientY-20)+'px';e.preventDefault();var t=tgt(e.clientX,e.clientY);$$(tSel,tscope).forEach(function(x){x.classList.toggle('hot',x===t)})}},{passive:false});
  function tgt(x,y){var el=document.elementFromPoint(x,y);return el&&el.closest?el.closest(tSel):null}
  function end(e){if(!drag||e.pointerId!==drag.pid)return;var d=drag;drag=null;if(!d.on)return;d.ghost.remove();d.it.classList.remove('dragging');$$(tSel,tscope).forEach(function(x){x.classList.remove('hot')});
    var t=tgt(e.clientX,e.clientY);d.it.dataset.noclick='1';setTimeout(function(){delete d.it.dataset.noclick},50);if(t&&tscope.contains(t))onDrop(d.it,t)}
  addEventListener('pointerup',end);addEventListener('pointercancel',end);
  scope.addEventListener('click',function(e){var it=e.target.closest(itemSel);if(it&&it.dataset.noclick){e.stopImmediatePropagation();e.preventDefault()}},true)}
/* ---------- vocabulary list (all 55 terms): tap a row to hear it and see its Chinese example; Arabic on demand ---------- */
function vocab(){var el=document.createElement('div');el.className='vocab';
  el.innerHTML='<div class="vf"><input type="search" class="vq" placeholder="搜索词语或拼音" aria-label="搜索词语"></div><div class="vl">'+D.terms.map(function(t,i){
    return'<div class="vr" data-i="'+i+'"><button class="vh"><span class="vz han" lang="zh-CN">'+esc(t.zh)+'</span><span class="vp">'+esc(t.py)+'</span></button><div class="vd" hidden>'+
     (t.zhg?'<div class="han vzg" lang="zh-CN" dir="ltr">'+esc(t.zhg)+'</div>':'<div class="mut">暂无中文释义</div>')+(t.ex?chunk({t:t.ex.t,zh:t.ex.t.map(function(x){return x[0]}).join(''),ar:t.ex.ar}):'')+'<div class="vga" dir="rtl" lang="ar"'+(S.ar?'':' hidden')+'>'+esc(t.ar)+'</div><button class="wbtn vsay" data-z="'+esc(t.zh)+'">朗读</button><button class="wbtn vara">عربي</button></div></div>'}).join('')+'</div>';
  el.addEventListener('click',function(e){var h=e.target.closest('.vh');if(h){var d=h.parentNode.querySelector('.vd');d.hidden=!d.hidden;if(!d.hidden)say(D.terms[+h.parentNode.dataset.i].zh,true);return}
    var s=e.target.closest('.vsay');if(s){say(s.dataset.z,true);return}var a=e.target.closest('.vara');if(a){var g=a.parentNode.querySelector('.vga');g.hidden=!g.hidden}});
  el.querySelector('.vq').addEventListener('input',function(){var q=this.value.trim().toLowerCase();$$('.vr',el).forEach(function(r){var t=D.terms[+r.dataset.i];r.hidden=q&&(t.zh+' '+t.py).toLowerCase().indexOf(q)<0})});return el}
return{D:D,S:S,save:save,$:$,$$:$$,esc:esc,shuffle:shuffle,say:say,xp:xp,mark:mark,toast:toast,theme:theme,toolbar:toolbar,tokens:tokens,chunk:chunk,img:img,IM:IM,exercise:exercise,mcq:mcq,tf:tf,cloze:cloze,match:match,cls:cls,order:order,solve:solve,dnd:dnd,vocab:vocab,reduce:reduce,ICSAY:ICSAY,closeW:closeW};
})();
window.__lc={S:LC.S,solve:LC.solve};
