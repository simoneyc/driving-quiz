{
// ---------- 基本工具 ----------
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mmss=s=>{s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const K=['(1)','(2)','(3)'];
const main=document.getElementById('main'),subEl=document.getElementById('sub'),ctl=document.getElementById('ctl'),qs=document.getElementById('qs');
const hideBtn=document.getElementById('hide'),starBtn=document.getElementById('staronly');
let D=null,where={};

// ---------- 深淺色 ----------
const themeBtn=document.getElementById('theme');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const syncTheme=()=>{themeBtn.textContent=isDark()?'淺色':'深色';themeBtn.setAttribute('aria-label',isDark()?'切換成淺色':'切換成深色')};
themeBtn.addEventListener('click',()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;store.set('drv-theme',t);syncTheme()});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',syncTheme)}catch(e){}
syncTheme();

// ---------- ★ 不熟 ----------
const star=new Set(store.get('drv-star-v1',[]));
const saveStar=()=>store.set('drv-star-v1',[...star]);

// ---------- 歷史紀錄 ----------
const HK='drv-hist-v1';
let hist=store.get(HK,[]);
const addHist=r=>{hist.unshift(r);hist=hist.slice(0,60);store.set(HK,hist)};

// ---------- 路由 ----------
const ROUTES={
 'bank-pen':{area:'bank',sec:'pen',t:'罰鍰與處分'},'bank-crim':{area:'bank',sec:'crim',t:'刑責'},'bank-img':{area:'bank',sec:'img',t:'圖形・手勢'},'bank-other':{area:'bank',sec:'other',t:'其他觀念題'},
 'note-table':{area:'note',t:'速查表'},'note-num':{area:'note',t:'數字整理'},'note-pun':{area:'note',t:'吊扣・吊銷'},
 'practice':{area:'practice'},'exam':{area:'exam'},'history':{area:'history'}};
const LEGACY={pen:'bank-pen',crim:'bank-crim',img:'bank-img',other:'bank-other',table:'note-table',num:'note-num',pun:'note-pun',quiz:'practice'};
const route=()=>{let h=(location.hash||'').slice(1);if(LEGACY[h])h=LEGACY[h];return ROUTES[h]?h:'practice'};

// ---------- 題目卡 ----------
const BCLS={'罰鍰':'b0','記點':'b0','講習':'b0','吊扣駕照':'b3','吊銷駕照':'b2','終身不得考領':'b2','吊扣牌照':'b1','吊銷牌照':'b2','沒入車輛':'b2','沒入器物':'b1','移置保管':'b1','刑責':'b2'};
const card=(n,o={})=>{const x=D.q[n];const pk=o.pick;
 return `<article class="q${o.review?' open':''}" id="${o.review?'r':'q'}-${x.n}" data-n="${x.n}"><div class="qh"><span class="no">第 ${x.n} 題</span>${x.b.map(b=>`<span class="b ${BCLS[b]||'b0'}">${esc(b)}</span>`).join('')}${o.review&&!pk?'<span class="b b2">未作答</span>':''}<button class="star" type="button" data-star="${x.n}" aria-pressed="${star.has(x.n)}" aria-label="標記不熟">★</button></div>${x.img.map(i=>`<img class="pic" loading="lazy" src="${esc(i)}" alt="第${x.n}題圖示">`).join('')}<p class="stem">${esc(x.s)}</p><ol class="op">${x.o.map((t,i)=>`<li data-k="${K[i]}" class="${i+1===x.a?'ok':(pk===i+1?'mine':'')}">${esc(t)}</li>`).join('')}</ol>${o.review?'':`<div class="cat">${esc(x.arch)}｜${esc(x.cat)}</div>`}</article>`};
const refs=ns=>ns.map(n=>`<button class="ref" type="button" data-go="${n}">${n}</button>`).join('');

// ---------- 題庫分類 ----------
const INTRO={pen:'依違規類型分組，標籤是正確答案提到的處分。',crim:'刑事責任題。',img:'有圖的題目，加上手勢文字題。',other:'依官方分類排列。'};
const bankView=sec=>{
 const term=qs.value.trim(),so=starBtn.getAttribute('aria-pressed')==='true';
 const s=D.sections.find(x=>x.id===sec);let html=`<p class="intro">${INTRO[sec]}</p>`,total=0;
 for(const g of s.groups){
  const nums=g.q.filter(n=>{const x=D.q[n];if(so&&!star.has(n))return false;if(!term)return true;return String(n)===term||(x.s+x.o.join('')+x.b.join('')).includes(term)});
  if(!nums.length)continue;total+=nums.length;
  html+=`<div class="grp"><h2>${esc(g.t)}</h2><span>${nums.length} 題</span></div><div class="list">${nums.map(n=>card(n)).join('')}</div>`;
 }
 if(!total)html+=`<div class="empty">${so?'這一類還沒有標記 ★ 的題目。':'找不到符合的題目。'}</div>`;
 return html};

// ---------- 重點整理 ----------
const CRIM=[['無照駕駛或酒駕致人傷亡','加重其刑至 1/2',[79]],['行經行人穿越道不讓行人致人傷亡','加重其刑至 1/2',[72,470]],['依規定行駛，行人或慢車擅自進入快車道致人傷亡','減輕其刑',[369]],['因疏忽致人死傷','刑事及民事責任都要負',[286]]];
const tableView=()=>{const term=qs.value.trim();let html='<p class="intro">金額單位：新臺幣元。點題號跳到原題。</p>',hit=0;
 for(const [g,rows] of QT){const keep=rows.filter(r=>!term||r.slice(0,4).join('').includes(term)||r[4].some(n=>String(n)===term));if(!keep.length)continue;hit+=keep.length;
  html+=`<div class="grp"><h2>${esc(g)}</h2></div><div class="tb"><table><thead><tr><th>違規</th><th>罰鍰</th><th>駕照</th><th>牌照・車輛・其他</th></tr></thead><tbody>${keep.map(r=>`<tr><td>${esc(r[0])}<div>${refs(r[4])}</div></td><td data-l="罰鍰">${esc(r[1])}</td><td data-l="駕照">${esc(r[2])}</td><td data-l="牌照・其他">${esc(r[3])}</td></tr>`).join('')}</tbody></table></div>`}
 if(!term)html+=`<p class="note">第 243、244 題對「不避讓緊急車輛」寫法不同：243 題含吊銷駕照、吊扣牌照 6 個月；244 題是未肇事罰 6,000–3萬、致人死傷罰 1萬–10萬並吊銷駕照及牌照。考試依各題選項作答。</p><div class="grp"><h2>刑責重點</h2></div><div class="tb"><table><thead><tr><th>情況</th><th>刑責</th><th></th><th></th></tr></thead><tbody>${CRIM.map(r=>`<tr><td>${esc(r[0])}<div>${refs(r[2])}</div></td><td data-l="刑責">${esc(r[1])}</td><td></td><td></td></tr>`).join('')}</tbody></table></div>`;
 else if(!hit)html+='<div class="empty">找不到符合的項目。</div>';
 return html};
const gridView=DATA=>{const term=qs.value.trim();let html='<p class="intro">點題號跳到原題。</p>',hit=0;
 for(const [g,note,rows] of DATA){
  const keep=rows.filter(r=>r[0]==='#'||!term||(r[0]+r[1]).includes(term)||r[2].some(n=>String(n)===term));
  const real=keep.filter(r=>r[0]!=='#');if(!real.length)continue;hit+=real.length;
  html+=`<div class="grp"><h2>${esc(g)}</h2>${note?`<span>${esc(note)}</span>`:''}</div><div class="nt">${keep.map((r,i)=>r[0]==='#'?((keep[i+1]&&keep[i+1][0]!=='#')?`<div class="nsub">${esc(r[1])}</div>`:''):`<div class="nr"><div class="nv">${esc(r[0])}</div><div>${esc(r[1])}${r[2].length?`<div>${refs(r[2])}</div>`:''}</div></div>`).join('')}</div>`}
 if(!hit)html+='<div class="empty">找不到符合的項目。</div>';
 return html};

// ---------- 題目範圍 ----------
const refsOf=DATA=>{const s=new Set();for(const [,,rows] of DATA)for(const r of rows)if(r[0]!=='#')for(const n of r[2])s.add(n);return [...s]};
const PUNB=['吊扣駕照','吊銷駕照','吊扣牌照','吊銷牌照','沒入車輛','終身不得考領'];
const secQ=id=>()=>{const s=D.sections.find(x=>x.id===id);return s?s.groups.flatMap(g=>g.q):[]};
const QSETS=[
 {id:'num',t:'數字題',get:()=>refsOf(NUM)},
 {id:'pun',t:'吊扣・吊銷題',get:()=>{const s=new Set(refsOf(PUN));for(const x of Object.values(D.q))if(x.b.some(b=>PUNB.includes(b)))s.add(x.n);return [...s]}},
 {id:'pen',t:'罰鍰與處分',get:secQ('pen')},{id:'crim',t:'刑責',get:secQ('crim')},{id:'img',t:'圖形・手勢',get:secQ('img')},{id:'other',t:'其他觀念題',get:secQ('other')},
 {id:'star',t:'★ 不熟的題',get:()=>[...star]},{id:'all',t:'全部題目',get:()=>Object.keys(D.q).map(Number)}];

// ---------- 練習 ----------
const Z={phase:'setup',sel:new Set(store.get('drv-psel',['num','pun'])),n:20,list:[],i:0,pick:{},auto:true,label:'',start:0,saved:false};
const pool=()=>{const s=new Set();for(const q of QSETS)if(Z.sel.has(q.id))for(const n of q.get())s.add(n);return [...s]};
const selLabel=()=>QSETS.filter(q=>Z.sel.has(q.id)).map(q=>q.t).join('、');
const startPractice=(list,label)=>{Z.list=list;Z.i=0;Z.pick={};Z.label=label;Z.start=Date.now();Z.saved=false;Z.phase=list.length?'run':'setup';if(route()!=='practice')location.hash='practice';else{render();toTop()}};
const finishPractice=()=>{Z.phase='done';const ans=Z.list.filter(n=>Z.pick[n]!==undefined);if(!Z.saved&&ans.length){Z.saved=true;const ok=ans.filter(n=>Z.pick[n]===D.q[n].a).length;
 addHist({id:Date.now(),ts:Date.now(),mode:'practice',label:Z.label,total:Z.list.length,answered:ans.length,correct:ok,secs:Math.round((Date.now()-Z.start)/1000),wrong:ans.filter(n=>Z.pick[n]!==D.q[n].a).map(n=>[n,Z.pick[n]])})}};
const practiceView=()=>{
 if(Z.phase==='setup'){const p=pool().length;
  return `<div class="box"><h2 class="bt">選範圍</h2><div class="chips">${QSETS.map(q=>`<button class="chip" type="button" data-qset="${q.id}" aria-pressed="${Z.sel.has(q.id)}">${esc(q.t)}<span>${q.get().length}</span></button>`).join('')}</div>
  <h2 class="bt">題數</h2><div class="chips">${[10,20,50,0].map(n=>`<button class="chip" type="button" data-qn="${n}" aria-pressed="${Z.n===n}">${n?n+' 題':'全部'}</button>`).join('')}</div>
  <label class="auto"><input type="checkbox" id="qauto" ${Z.auto?'checked':''}> 答錯的題自動加 ★</label>
  <button class="go" type="button" data-act="pstart" ${p?'':'disabled'}>開始練習（範圍內共 ${p} 題）</button></div>`}
 if(Z.phase==='run'){const n=Z.list[Z.i],x=D.q[n],pk=Z.pick[n],ok=Object.entries(Z.pick).filter(([k,v])=>v===D.q[k].a).length;
  return `<div class="qzbar"><span>練習 ${Z.i+1} / ${Z.list.length}</span><span>答對 ${ok}</span><button class="ref" type="button" data-act="pquit">結束</button></div><div class="prog"><i style="width:${(Z.i/Z.list.length*100).toFixed(1)}%"></i></div>
  <article class="qz"><div class="no">第 ${x.n} 題</div>${x.img.map(i=>`<img class="pic" src="${esc(i)}" alt="第${x.n}題圖示">`).join('')}<p class="stem">${esc(x.s)}</p>
  <div class="opts">${x.o.map((t,i)=>{const c=pk?(i+1===x.a?' right':(i+1===pk?' wrong':'')):'';return `<button class="opt${c}" type="button" data-pans="${i+1}" ${pk?'disabled':''}><b>${K[i]}</b>${esc(t)}</button>`}).join('')}</div>
  ${pk?`<div class="fb ${pk===x.a?'y':'n'}">${pk===x.a?'答對了':'答錯了，正確答案是 '+K[x.a-1]}</div><div class="stick"><button class="go" type="button" data-act="pnext">${Z.i+1<Z.list.length?'下一題':'看結果'}</button></div>`:''}</article>`}
 const ans=Z.list.filter(n=>Z.pick[n]!==undefined),wrong=ans.filter(n=>Z.pick[n]!==D.q[n].a),ok=ans.length-wrong.length;
 return `<div class="box"><div class="score">${ok}<small> / ${ans.length} 題答對</small></div><p class="intro">${ans.length?Math.round(ok/ans.length*100)+'%':''}${wrong.length&&Z.auto?'，答錯的題已加 ★':''}${ans.length?'，已存入紀錄':''}</p>
 <div class="row">${wrong.length?`<button class="go" type="button" data-act="predo">只練答錯的 ${wrong.length} 題</button>`:''}<button class="go alt" type="button" data-act="pagain">同範圍再來一次</button><button class="go alt" type="button" data-act="psetup">換範圍</button></div></div>
 ${wrong.length?`<div class="grp"><h2>答錯的題</h2><span>${wrong.length} 題</span></div><div class="list">${wrong.map(n=>card(n,{review:true,pick:Z.pick[n]})).join('')}</div>`:''}`};

// ---------- 模擬考 ----------
const EN=50,PASS=85;
const E={phase:'intro',list:[],pick:{},i:0,start:0,end:0,saved:false};
const buildExam=()=>{const by={};for(const x of Object.values(D.q))(by[x.arch]=by[x.arch]||[]).push(x.n);
 const keys=Object.keys(by),tot=Object.values(by).reduce((a,v)=>a+v.length,0);
 const raw=keys.map(k=>({k,v:EN*by[k].length/tot}));raw.forEach(r=>r.n=Math.floor(r.v));let left=EN-raw.reduce((a,r)=>a+r.n,0);
 raw.slice().sort((a,b)=>(b.v-b.n)-(a.v-a.n)).forEach(r=>{if(left>0){r.n++;left--}});
 return shuffle(raw.flatMap(r=>shuffle(by[r.k].slice()).slice(0,r.n)))};
let tick=null;
const stopTick=()=>{if(tick){clearInterval(tick);tick=null}};
const startTick=()=>{stopTick();tick=setInterval(()=>{const t=document.getElementById('etime');if(t)t.textContent=mmss((Date.now()-E.start)/1000);else stopTick()},1000)};
const examScore=()=>{const ok=E.list.filter(n=>E.pick[n]===D.q[n].a).length;return {ok,score:ok*(100/EN)}};
const submitExam=()=>{E.phase='done';E.end=Date.now();stopTick();const {ok,score}=examScore();
 const wrong=E.list.filter(n=>E.pick[n]!==D.q[n].a);
 if(!E.saved){E.saved=true;for(const n of wrong)star.add(n);saveStar();
  addHist({id:Date.now(),ts:Date.now(),mode:'exam',label:'模擬考 50 題',total:EN,answered:E.list.filter(n=>E.pick[n]!==undefined).length,correct:ok,score,secs:Math.round((E.end-E.start)/1000),wrong:wrong.map(n=>[n,E.pick[n]||0])})}
 render();toTop()};
const examView=()=>{
 if(E.phase==='intro')return `<div class="box"><h2 class="bt">模擬考</h2><ul class="rules"><li>50 題選擇題，每題 2 分，85 分及格（答對 43 題以上）。</li><li>依官方三大架構的比例，從 1090 題隨機抽題。</li><li>交卷前不顯示答案，可以前後跳題、改答案。</li><li>正式考試另有 5 題危險感知影片題，本站以題庫題代替。</li><li>答錯的題自動加 ★，成績存進「紀錄」。</li></ul><button class="go" type="button" data-act="estart">開始考試</button></div>`;
 if(E.phase==='run'){const n=E.list[E.i],x=D.q[n],pk=E.pick[n],done=E.list.filter(k=>E.pick[k]!==undefined).length;
  return `<div class="qzbar"><span>第 ${E.i+1} / ${EN} 題</span><span>已作答 ${done}</span><span class="timer" id="etime">${mmss((Date.now()-E.start)/1000)}</span><button class="ref" type="button" data-act="esubmit">交卷</button></div>
  <div class="grid">${E.list.map((k,j)=>`<button type="button" data-ej="${j}" class="${j===E.i?'cur ':''}${E.pick[k]!==undefined?'done':''}" aria-label="第${j+1}題">${j+1}</button>`).join('')}</div>
  <article class="qz"><div class="no">第 ${E.i+1} 題</div>${x.img.map(i=>`<img class="pic" src="${esc(i)}" alt="圖示">`).join('')}<p class="stem">${esc(x.s)}</p>
  <div class="opts">${x.o.map((t,i)=>`<button class="opt${pk===i+1?' sel':''}" type="button" data-eans="${i+1}"><b>${K[i]}</b>${esc(t)}</button>`).join('')}</div>
  <div class="stick"><button class="go alt" type="button" data-act="eprev" ${E.i===0?'disabled':''}>上一題</button>${E.i+1<EN?`<button class="go" type="button" data-act="enext">下一題</button>`:`<button class="go" type="button" data-act="esubmit">交卷</button>`}</div></article>`}
 const {ok,score}=examScore(),pass=score>=PASS,wrong=E.list.filter(n=>E.pick[n]!==D.q[n].a);
 return `<div class="box"><div class="score">${score}<small> 分</small></div><span class="verdict ${pass?'pass':'fail'}">${pass?'及格':'不及格'}</span><p class="intro">答對 ${ok} / ${EN} 題・用時 ${mmss((E.end-E.start)/1000)}・已存入紀錄</p>
 <div class="grid">${E.list.map((k,j)=>`<button type="button" data-rgo="${k}" class="${E.pick[k]===D.q[k].a?'o':'x'}" aria-label="第${j+1}題">${j+1}</button>`).join('')}</div>
 <div class="row">${wrong.length?`<button class="go" type="button" data-act="ewrong">練習答錯的 ${wrong.length} 題</button>`:''}<button class="go alt" type="button" data-act="estart">再考一次</button><a class="go alt" href="#history" style="text-decoration:none;display:flex;align-items:center">看紀錄</a></div></div>
 ${wrong.length?`<div class="grp"><h2>答錯與未作答</h2><span>${wrong.length} 題</span></div><div class="list">${wrong.map(n=>card(n,{review:true,pick:E.pick[n]})).join('')}</div>`:''}`};

// ---------- 紀錄 ----------
let openH=null;
const fmtDate=ts=>{const d=new Date(ts);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const histView=()=>{
 if(!hist.length)return `<div class="empty">還沒有紀錄。完成一次練習或模擬考後，成績會出現在這裡。</div>`;
 const ex=hist.filter(h=>h.mode==='exam'),last=ex.slice(0,12).reverse();
 const avg=ex.length?Math.round(ex.reduce((a,h)=>a+h.score,0)/ex.length):0,best=ex.length?Math.max(...ex.map(h=>h.score)):0;
 let html=`<div class="stats"><div><b>${ex.length}</b><small>模擬考次數</small></div><div><b>${ex.length?avg:'–'}</b><small>平均分數</small></div><div><b>${ex.length?best:'–'}</b><small>最高分</small></div></div>`;
 if(last.length)html+=`<div class="grp" style="margin-top:4px"><h2>最近模擬考</h2><span>虛線是 85 分及格線</span></div><div class="bars"><div class="pl" style="bottom:${8+0.85*72}px"></div>${last.map(h=>`<i class="${h.score>=PASS?'':'f'}" style="height:${Math.max(3,h.score/100*72)}px"><span>${h.score}</span></i>`).join('')}</div>`;
 html+=`<div class="grp"><h2>全部紀錄</h2><span>${hist.length} 筆，點一下看錯題</span></div><div class="hist">`;
 for(const h of hist){const isE=h.mode==='exam',val=isE?h.score:(h.answered?Math.round(h.correct/h.answered*100)+'%':'–'),fail=isE?h.score<PASS:false;
  html+=`<button class="hi" type="button" data-hid="${h.id}" aria-expanded="${openH===h.id}"><b>${isE?'模擬考':'練習'}・${esc(h.label)}</b><span class="s${fail?' f':''}">${val}</span><small>${fmtDate(h.ts)}・答對 ${h.correct}/${h.answered}${h.total>h.answered?`（共 ${h.total} 題）`:''}・${mmss(h.secs)}</small></button>`;
  if(openH===h.id){const w=h.wrong.filter(([n])=>D.q[n]);html+=w.length?`<div class="row" style="margin:4px 0"><button class="go" type="button" data-act="hwrong" data-hw="${h.id}">練習這次錯的 ${w.length} 題</button></div><div class="list">${w.map(([n,p])=>card(n,{review:true,pick:p||undefined})).join('')}</div>`:'<div class="empty">這次全對。</div>'}}
 html+=`</div><div class="row" style="margin-top:18px"><button class="go alt" type="button" data-act="hclear">清除全部紀錄</button></div>`;
 return html};

// ---------- 對話框 ----------
const ask=(msg,okText,onOk)=>{const d=document.createElement('div');d.className='dlg';d.innerHTML=`<div role="dialog" aria-modal="true"><p></p><div class="row"><button class="go alt" type="button" data-x="0">取消</button><button class="go warn" type="button" data-x="1"></button></div></div>`;
 d.querySelector('p').textContent=msg;d.querySelector('[data-x="1"]').textContent=okText;
 d.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(e.target===d||b){d.remove();if(b&&b.dataset.x==='1')onOk()}});document.body.appendChild(d);d.querySelector('[data-x="1"]').focus()};

// ---------- 畫面 ----------
const toTop=()=>window.scrollTo({top:document.querySelector('.bar').offsetTop});
const subFor=area=>{
 if(area==='bank')return D.sections.map(s=>`<a href="#bank-${s.id}" data-r="bank-${s.id}">${esc(ROUTES['bank-'+s.id].t)}<span>${s.groups.reduce((a,g)=>a+g.q.length,0)}</span></a>`).join('');
 if(area==='note'){const c={'note-table':QT.reduce((a,g)=>a+g[1].length,0),'note-num':NUM.reduce((a,g)=>a+g[2].filter(r=>r[0]!=='#').length,0),'note-pun':PUN.reduce((a,g)=>a+g[2].filter(r=>r[0]!=='#').length,0)};
  return Object.keys(c).map(r=>`<a href="#${r}" data-r="${r}">${ROUTES[r].t}<span>${c[r]}</span></a>`).join('')}
 return ''};
let lastArea=null;
const render=()=>{if(!D)return;
 const r=route(),R=ROUTES[r];
 document.querySelectorAll('#nav a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.area===R.area));
 if(lastArea!==R.area){subEl.innerHTML=subFor(R.area);lastArea=R.area}
 subEl.querySelectorAll('a').forEach(a=>a.toggleAttribute('aria-current',a.dataset.r===r));
 ctl.hidden=!(R.area==='bank'||R.area==='note');hideBtn.hidden=starBtn.hidden=R.area!=='bank';
 document.body.classList.toggle('hide',R.area==='bank'&&hideBtn.getAttribute('aria-pressed')==='true');
 if(R.area!=='exam'||E.phase!=='run')stopTick();
 if(R.area==='bank')main.innerHTML=bankView(R.sec);
 else if(r==='note-table')main.innerHTML=tableView();
 else if(r==='note-num')main.innerHTML=gridView(NUM);
 else if(r==='note-pun')main.innerHTML=gridView(PUN);
 else if(r==='practice')main.innerHTML=practiceView();
 else if(r==='exam'){main.innerHTML=examView();if(E.phase==='run'&&!tick)startTick()}
 else main.innerHTML=histView();
};

// ---------- 跳到題目 ----------
let pend=null;
const toPend=()=>{const n=pend;pend=null;const el=document.getElementById('q-'+n);if(!el)return;const f=()=>window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-document.querySelector('.bar').offsetHeight-10);f();setTimeout(f,300);setTimeout(f,900);el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2000)};
const go=n=>{const sid=where[n];if(!sid)return;qs.value='';starBtn.setAttribute('aria-pressed','false');pend=n;const h='bank-'+sid;if(route()!==h)location.hash=h;else{render();toPend()}};

// ---------- 事件 ----------
window.addEventListener('hashchange',()=>{render();if(pend)toPend();else toTop()});
let tmr;qs.addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(render,200)});
hideBtn.addEventListener('click',()=>{const on=hideBtn.getAttribute('aria-pressed')!=='true';hideBtn.setAttribute('aria-pressed',on);document.querySelectorAll('.q.open:not([id^="r-"])').forEach(q=>q.classList.remove('open'));render()});
starBtn.addEventListener('click',()=>{starBtn.setAttribute('aria-pressed',starBtn.getAttribute('aria-pressed')!=='true');render()});
main.addEventListener('click',e=>{const t=e.target;
 const g=t.closest('[data-go]');if(g){go(+g.dataset.go);return}
 const s=t.closest('[data-star]');if(s){const n=+s.dataset.star;star.has(n)?star.delete(n):star.add(n);s.setAttribute('aria-pressed',star.has(n));saveStar();return}
 // 練習
 const qset=t.closest('[data-qset]');if(qset){const id=qset.dataset.qset;Z.sel.has(id)?Z.sel.delete(id):Z.sel.add(id);store.set('drv-psel',[...Z.sel]);render();return}
 const qn=t.closest('[data-qn]');if(qn){Z.n=+qn.dataset.qn;render();return}
 if(t.id==='qauto'){Z.auto=t.checked;return}
 const pa=t.closest('[data-pans]');if(pa){const n=Z.list[Z.i];if(Z.pick[n]===undefined){Z.pick[n]=+pa.dataset.pans;if(Z.pick[n]!==D.q[n].a&&Z.auto){star.add(n);saveStar()}render()}return}
 // 模擬考
 const ea=t.closest('[data-eans]');if(ea){E.pick[E.list[E.i]]=+ea.dataset.eans;render();return}
 const ej=t.closest('[data-ej]');if(ej){E.i=+ej.dataset.ej;render();return}
 const rg=t.closest('[data-rgo]');if(rg){const el=document.getElementById('r-'+rg.dataset.rgo);if(el)window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-document.querySelector('.bar').offsetHeight-10);return}
 // 紀錄
 const hi=t.closest('[data-hid]');if(hi){const id=+hi.dataset.hid;openH=openH===id?null:id;render();return}
 const a=t.closest('[data-act]');
 if(a){const act=a.dataset.act;
  if(act==='pstart'){const p=shuffle(pool());startPractice(Z.n?p.slice(0,Z.n):p,selLabel())}
  else if(act==='pnext'){if(Z.i+1<Z.list.length)Z.i++;else finishPractice();render();toTop()}
  else if(act==='pquit'){finishPractice();render()}
  else if(act==='predo')startPractice(shuffle(Z.list.filter(n=>Z.pick[n]!==undefined&&Z.pick[n]!==D.q[n].a)),'答錯重練')
  else if(act==='pagain'){const p=shuffle(pool());startPractice(Z.n?p.slice(0,Z.n):p,selLabel())}
  else if(act==='psetup'){Z.phase='setup';render()}
  else if(act==='estart'){E.list=buildExam();E.pick={};E.i=0;E.start=Date.now();E.end=0;E.saved=false;E.phase='run';render();toTop()}
  else if(act==='enext'){if(E.i+1<EN)E.i++;render();toTop()}
  else if(act==='eprev'){if(E.i>0)E.i--;render();toTop()}
  else if(act==='esubmit'){const left=E.list.filter(n=>E.pick[n]===undefined).length;if(left)ask(`還有 ${left} 題沒作答，確定要交卷嗎？`,'交卷',submitExam);else submitExam()}
  else if(act==='ewrong')startPractice(shuffle(E.list.filter(n=>E.pick[n]!==D.q[n].a)),'模擬考錯題')
  else if(act==='hwrong'){const h=hist.find(x=>x.id===+a.dataset.hw);if(h)startPractice(shuffle(h.wrong.map(w=>w[0]).filter(n=>D.q[n])),'紀錄錯題')}
  else if(act==='hclear')ask('確定要清除全部測驗紀錄嗎？★ 標記會保留。','清除',()=>{hist=[];store.set(HK,hist);openH=null;render()});
  return}
 const q=t.closest('.q');if(q&&!q.id.startsWith('r-')&&document.body.classList.contains('hide'))q.classList.toggle('open');
});

// ---------- 載入 ----------
fetch('data.json').then(r=>r.json()).then(d=>{D=d;for(const s of d.sections)for(const g of s.groups)for(const n of g.q)where[n]=s.id;
 const h=(location.hash||'').slice(1);if(LEGACY[h])history.replaceState(null,'','#'+LEGACY[h]);render()}).catch(()=>{main.innerHTML='<div class="empty">題庫讀取失敗，請重新整理頁面。</div>'});
}
