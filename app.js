{
// ---------- 基本工具 ----------
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const mmss=s=>{s=Math.max(0,Math.round(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`};
const K=['(1)','(2)','(3)'];
const $=id=>document.getElementById(id);
const main=$('main'),ctl=$('ctl'),qs=$('qs'),hideBtn=$('hide'),starBtn=$('staronly');
let D=null,where={};
const EN=50,PASS=85;

// ---------- 圖示 ----------
const I=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC={
 pen:I('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9v.01M18 15v.01"/>'),
 crim:I('<path d="M14 4l6 6M11 7l6 6M12.5 5.5l-6 6 3 3 6-6"/><path d="M8 13l-5 5"/><path d="M13 20h8"/>'),
 img:I('<path d="M12 3l9.5 16.5h-19z"/><path d="M12 10v4M12 17v.01"/>'),
 other:I('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>'),
 table:I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/>'),
 num:I('<path d="M5 8l2-2v12M10.5 8.5a2.2 2.2 0 1 1 3.4 2.3L10.5 18H15"/><path d="M17.5 7h3l-2 4a2.4 2.4 0 1 1-2 3.6"/>'),
 pun:I('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2 3-2s2.4.5 3 2M14 10h4M14 13h3"/><path d="M4 20L20 4"/>'),
 exam:I('<path d="M8 3h8l3 3v15H5V3z"/><path d="M9 9l1.5 1.5L13 8M9 15l1.5 1.5L13 14M15 9h1M15 15h1"/>'),
 bolt:I('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
 hist:I('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>'),
 wrong:I('<path d="M5 4h11l3 3v13H5z"/><path d="M9.5 10.5l5 5M14.5 10.5l-5 5"/>'),
 star:I('<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2L12 17.4l-5.6 2.9 1.1-6.2L3 9.7l6.2-.9z"/>'),
 moon:I('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
 sun:I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
 dl:I('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
 vid:I('<rect x="2" y="5" width="15" height="14" rx="2"/><path d="M17 10l5-3v10l-5-3"/><path d="M8 9.5v5l4-2.5z"/>'),
 chat:I('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
 flag:I('<path d="M5 21V4h11l-1.5 4L16 12H5"/>'),
 info:I('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>')};

// ---------- 深淺色 ----------
const themeBtn=$('theme');
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};
const syncTheme=()=>{themeBtn.innerHTML=isDark()?IC.sun:IC.moon;themeBtn.setAttribute('aria-label',isDark()?'切換成淺色':'切換成深色')};
const toggleTheme=()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;store.set('drv-theme',t);syncTheme();if(route()==='home')render()};
themeBtn.addEventListener('click',toggleTheme);
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',syncTheme)}catch(e){}
syncTheme();

// ---------- 個人資料（只存在瀏覽器） ----------
const star=new Set(store.get('drv-star-v1',[]));
const saveStar=()=>store.set('drv-star-v1',[...star]);
const seen=store.get('drv-seen-v1',{}); // 題號 → 1 最近答對 / 0 最近答錯
const mark=(n,ok)=>{seen[n]=ok?1:0;store.set('drv-seen-v1',seen)};
const wrongList=()=>Object.keys(seen).filter(k=>seen[k]===0).map(Number);
const HK='drv-hist-v1';
let hist=store.get(HK,[]);
const addHist=r=>{hist.unshift(r);hist=hist.slice(0,60);store.set(HK,hist)};

// ---------- 路由 ----------
const ROUTES={home:{area:'home'},
 'bank-pen':{area:'bank',sec:'pen',t:'罰鍰與處分'},'bank-crim':{area:'bank',sec:'crim',t:'刑責'},'bank-img':{area:'bank',sec:'img',t:'圖形・手勢'},'bank-other':{area:'bank',sec:'other',t:'其他觀念題'},'bank-vid':{area:'bank',sec:'vid',t:'影片題'},
 'note-table':{area:'note',t:'速查表'},'note-num':{area:'note',t:'數字整理'},'note-pun':{area:'note',t:'吊扣・吊銷'},
 practice:{area:'practice',t:'自選練習'},exam:{area:'practice',t:'模擬考'},
 history:{area:'me',t:'測驗紀錄'},wrong:{area:'me',t:'錯題本'},star:{area:'me',t:'收藏'},about:{area:'me',t:'關於本站'}};
const PAGE_SUB={'note-table':'罰鍰・駕照・牌照一表看完','note-num':'年齡・距離・速度・時長・金額・時間','note-pun':'吊扣・吊銷・沒入分類整理',practice:'自選範圍，答完馬上看對錯',exam:'45 題選擇題＋5 題影片題',history:'只存在這台裝置',wrong:'最近一次答錯的題',star:'你點過 ★ 的題',about:''};
const LEGACY={pen:'bank-pen',crim:'bank-crim',img:'bank-img',other:'bank-other',table:'note-table',num:'note-num',pun:'note-pun',quiz:'practice'};
const route=()=>{let h=(location.hash||'').slice(1);if(LEGACY[h])h=LEGACY[h];return ROUTES[h]?h:'home'};

// ---------- 題目卡 ----------
const BCLS={'罰鍰':'b0','記點':'b0','講習':'b0','吊扣駕照':'b3','吊銷駕照':'b2','終身不得考領':'b2','吊扣牌照':'b1','吊銷牌照':'b2','沒入車輛':'b2','沒入器物':'b1','移置保管':'b1','刑責':'b2'};
const card=(n,o={})=>{const x=D.q[n];const pk=o.pick;
 return `<article class="q${o.review?' open':''}" id="${o.review?'r':'q'}-${x.n}" data-n="${x.n}"><div class="qh"><span class="no">${x.code||'#'+x.n}</span>${x.b.map(b=>`<span class="b ${BCLS[b]||'b0'}">${esc(b)}</span>`).join('')}${o.unans?'<span class="b b2">未作答</span>':''}${cmtBtn(x.n)}<button class="star" type="button" data-star="${x.n}" aria-pressed="${star.has(x.n)}" aria-label="收藏">★</button></div>${media(x,true)}<p class="stem">${esc(x.s)}</p><ol class="op">${x.o.map((t,i)=>`<li data-k="${K[i]}" class="${i+1===x.a?'ok':(pk===i+1?'mine':'')}">${esc(t)}</li>`).join('')}</ol>${o.review?'':`<div class="cat">${esc(x.arch)}｜${esc(x.cat)}</div>`}</article>`};
const media=(x,lazy)=>x.vid?`<div class="vbox"><video controls playsinline preload="metadata" src="video/${esc(x.vid)}.mp4" data-url="${esc(x.url)}"></video></div><a class="vlink" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">在公路局網站看這支影片 ↗</a>`:x.img.map(i=>`<img class="pic"${lazy?' loading="lazy"':''} src="${esc(i)}" alt="第${x.n}題圖示">`).join('');
const refs=ns=>ns.map(n=>`<button class="ref" type="button" data-go="${n}">${n}</button>`).join('');
const secCount=id=>{const s=D.sections.find(x=>x.id===id);return s?s.groups.reduce((a,g)=>a+g.q.length,0):0};
const rowCount=DATA=>DATA.reduce((a,g)=>a+g[2].filter(r=>r[0]!=='#').length,0);
const qtCount=()=>QT.reduce((a,g)=>a+g[1].length,0);

// ---------- 首頁 ----------
const gauge=v=>{const cx=100,cy=100,r=78,a0=150,sweep=240,pt=(deg,rr)=>{const t=deg*Math.PI/180;return [cx+rr*Math.cos(t),cy+rr*Math.sin(t)]};
 const f=n=>n.toFixed(1);
 const arc=(from,to,rr)=>{const [x1,y1]=pt(from,rr),[x2,y2]=pt(to,rr);return `M${f(x1)} ${f(y1)}A${rr} ${rr} 0 ${to-from>180?1:0} 1 ${f(x2)} ${f(y2)}`};
 let ticks='';for(let i=0;i<=20;i++){const d=a0+sweep*i/20,[x1,y1]=pt(d,r-14),[x2,y2]=pt(d,r-(i%2?18:22));ticks+=`<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="var(--mute)" stroke-width="${i%2?1:1.6}" opacity=".55"/>`}
 const pd=a0+sweep*.85,[px1,py1]=pt(pd,r-26),[px2,py2]=pt(pd,r+8),[lx,ly]=pt(pd,r+17);
 const val=v==null?0:Math.max(0,Math.min(100,v)),end=a0+sweep*val/100,[dx,dy]=pt(end,r);
 return `<svg viewBox="0 0 200 168" role="img" aria-label="模擬考平均 ${v==null?'尚無':v} 分"><defs><linearGradient id="gg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="var(--vio)"/><stop offset="1" stop-color="var(--cy)"/></linearGradient></defs>
 <path d="${arc(a0,a0+sweep,r)}" fill="none" stroke="var(--edge)" stroke-width="10" stroke-linecap="round"/>
 ${val>0?`<path d="${arc(a0,end,r)}" fill="none" stroke="url(#gg)" stroke-width="10" stroke-linecap="round"/><circle cx="${f(dx)}" cy="${f(dy)}" r="8" fill="var(--cy)" opacity=".3"/><circle cx="${f(dx)}" cy="${f(dy)}" r="4" fill="#fff"/>`:''}
 ${ticks}<line x1="${f(px1)}" y1="${f(py1)}" x2="${f(px2)}" y2="${f(py2)}" stroke="var(--amb)" stroke-width="2.5" stroke-linecap="round"/><text x="${f(lx)}" y="${f(ly+4)}" font-family="Rajdhani,sans-serif" font-weight="700" font-size="12" fill="var(--amb)" text-anchor="middle">85</text></svg>`};
const homeView=()=>{
 const ex=hist.filter(h=>h.mode==='exam'),avg=ex.length?Math.round(ex.reduce((a,h)=>a+h.score,0)/ex.length):null,last=ex[0],passRate=ex.length?Math.round(ex.filter(h=>h.score>=PASS).length/ex.length*100):null;
 const tot=Object.keys(D.q).length,vals=Object.values(seen),ok=vals.filter(v=>v===1).length,ng=vals.filter(v=>v===0).length,pct=Math.round((ok+ng)/tot*100),w=wrongList().length;
 return `<section class="hero panel"><div class="gauge">${gauge(avg)}<div class="gv"><b class="num">${avg==null?'--':avg}</b><span>模擬考平均</span></div></div>
 <div class="read"><div><small>最近模擬</small><b class="num">${last?last.score:'--'}<i>分</i></b></div><div><small>累積模擬</small><b class="num">${ex.length}<i>次</i></b></div><div><small>及格率</small><b class="num">${passRate==null?'--':passRate}<i>%</i></b></div></div>
 <button class="cta" type="button" data-act="estart">${IC.exam}開始模擬考・50 題</button></section>
 <section class="mast panel"><div class="mh"><b>題庫掌握度</b><span class="num">${pct}%</span></div><div class="mbar"><i class="ok" style="width:${ok/tot*100}%"></i><i class="ng" style="width:${ng/tot*100}%"></i></div>
 <div class="leg"><span style="--c:var(--mint)">最近答對 <b class="num">${ok}</b></span><span style="--c:var(--red)">最近答錯 <b class="num">${ng}</b></span><span style="--c:var(--edge)">還沒做 <b class="num">${tot-ok-ng}</b></span></div></section>
 <section class="bento">
 <div class="card span2 wide"><div class="ch">${IC.table}題庫分類<span class="tot num">1100 題</span></div>
  <div class="seg">${CATS.map(c=>`<i style="--c:${c.c};flex:${Math.max(secCount(c.id),8)}"></i>`).join('')}</div>
  <div class="route">${CATS.map(c=>`<a href="#bank-${c.id}"><span class="lane" style="--c:${c.c}"></span><b>${c.t}</b><span class="num">${secCount(c.id)}</span><span class="chev">›</span></a>`).join('')}</div></div>
 <div class="card"><div class="ch">${IC.num}重點整理</div><div class="cs">把容易混的規定排在一起</div>
  <div class="mini"><a href="#note-num"><span class="num">${rowCount(NUM)}</span><span>數字整理</span></a><a href="#note-pun"><span class="num">${rowCount(PUN)}</span><span>吊扣・吊銷</span></a><a href="#note-table"><span class="num">${qtCount()}</span><span>速查表</span></a></div></div>
 <div class="card"><div class="ch">${IC.bolt}練習</div><div class="cs">自選範圍，答完馬上看對錯</div>
  <div class="big" style="--c:var(--cy)">10<small>題・今日任務</small></div><div class="cs">數字＋吊扣吊銷，最容易混的兩類</div>
  <button class="pill solid" type="button" data-act="mission">開始任務</button><a class="pill" href="#practice">自選範圍 ›</a></div>
 <a class="card" href="#wrong"><div class="ch">${IC.wrong}錯題本</div><div class="big" style="--c:var(--red)">${w}<small>題</small></div><div class="cs">答錯自動加入，答對就移出</div></a>
 <a class="card" href="#star"><div class="ch">${IC.star}收藏</div><div class="big" style="--c:var(--amb)">${star.size}<small>題</small></div><div class="cs">在題目右上角點 ★</div></a>
 <a class="card span2" href="#history"><div class="ch">${IC.hist}測驗紀錄<span class="tot num">${hist.length} 筆</span></div><div class="spark">${spark(ex)}</div><div class="cs">${ex.length?'最近 '+Math.min(ex.length,12)+' 次模擬考分數，虛線是 85 分':'考過模擬考後，這裡會畫出分數走勢'}</div></a>
 </section>
 <div class="links"><button type="button" data-act="theme">${isDark()?IC.sun:IC.moon}${isDark()?'淺色模式':'深色模式'}</button><a href="#about">${IC.info}關於本站</a><a href="https://www.thb.gov.tw/News_Download.aspx?n=284&amp;sms=12823" target="_blank" rel="noopener noreferrer">${IC.dl}官方題庫</a></div>
 <p class="hfoot">非官方整理・內容以公路局最新題庫為準</p>`};
const CATS=[{id:'pen',t:'罰鍰與處分',c:'#f0a92b'},{id:'crim',t:'刑責',c:'#ff5d7a'},{id:'img',t:'圖形・手勢',c:'#35c8f2'},{id:'other',t:'其他觀念',c:'#38e0a8'},{id:'vid',t:'影片題',c:'#9b8bff'}];
const spark=ex=>{const pts=ex.slice(0,12).reverse();const W=300,H=56;
 const y=v=>H-4-(v/100)*(H-10),py=y(85);
 let svg=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="${W}" y1="${py}" y2="${py}" stroke="var(--amb)" stroke-dasharray="4 4" opacity=".7" vector-effect="non-scaling-stroke"/>`;
 if(pts.length){const step=pts.length>1?W/(pts.length-1):0,xy=pts.map((h,i)=>[pts.length>1?i*step:W/2,y(h.score)]);
  if(xy.length>1)svg+=`<polyline points="${xy.map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="var(--cy)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  svg+=xy.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" fill="${pts[i].score>=PASS?'var(--mint)':'var(--red)'}"/>`).join('')}
 return svg+'</svg>'};

// ---------- 題庫分類 ----------
const INTRO={vid:'危險感知影片題。正式考試會從這 10 題抽 5 題，看完影片再作答。',pen:'依違規類型分組，標籤是正確答案提到的處分。',crim:'刑事責任題。',img:'有圖的題目，加上手勢文字題。',other:'依官方分類排列。'};
const bankView=sec=>{
 const term=qs.value.trim(),so=starBtn.getAttribute('aria-pressed')==='true';
 const s=D.sections.find(x=>x.id===sec);let html=`<p class="intro">${INTRO[sec]}</p>`,total=0;
 for(const g of s.groups){
  const nums=g.q.filter(n=>{const x=D.q[n];if(so&&!star.has(n))return false;if(!term)return true;return String(n)===term||(x.s+x.o.join('')+x.b.join('')).includes(term)});
  if(!nums.length)continue;total+=nums.length;
  html+=`<div class="grp"><h2>${esc(g.t)}</h2><span>${nums.length} 題</span></div><div class="list">${nums.map(n=>card(n)).join('')}</div>`;
 }
 if(!total)html+=`<div class="empty">${so?'這一類還沒有收藏的題目。':'找不到符合的題目。'}</div>`;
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
 {id:'pen',t:'罰鍰與處分',get:secQ('pen')},{id:'crim',t:'刑責',get:secQ('crim')},{id:'img',t:'圖形・手勢',get:secQ('img')},{id:'other',t:'其他觀念題',get:secQ('other')},{id:'vid',t:'影片題',get:secQ('vid')},
 {id:'wrong',t:'錯題本',get:wrongList},{id:'star',t:'收藏',get:()=>[...star]},{id:'fresh',t:'還沒做過的',get:()=>Object.keys(D.q).map(Number).filter(n=>seen[n]===undefined)},{id:'all',t:'全部題目',get:()=>Object.keys(D.q).map(Number)}];

// ---------- 練習 ----------
const Z={phase:'setup',sel:new Set(store.get('drv-psel',['num','pun'])),n:20,list:[],i:0,pick:{},auto:true,label:'',start:0,saved:false};
const pool=()=>{const s=new Set();for(const q of QSETS)if(Z.sel.has(q.id))for(const n of q.get())s.add(n);return [...s]};
const selLabel=()=>QSETS.filter(q=>Z.sel.has(q.id)).map(q=>q.t).join('、');
const startPractice=(list,label)=>{Z.list=list;Z.i=0;Z.pick={};Z.label=label;Z.start=Date.now();Z.saved=false;Z.phase=list.length?'run':'setup';if(route()!=='practice')location.hash='practice';else{render();toTop()}};
const finishPractice=()=>{Z.phase='done';const ans=Z.list.filter(n=>Z.pick[n]!==undefined);if(!Z.saved&&ans.length){Z.saved=true;const ok=ans.filter(n=>Z.pick[n]===D.q[n].a).length;
 addHist({id:Date.now(),ts:Date.now(),mode:'practice',label:Z.label,total:Z.list.length,answered:ans.length,correct:ok,secs:Math.round((Date.now()-Z.start)/1000),wrong:ans.filter(n=>Z.pick[n]!==D.q[n].a).map(n=>[n,Z.pick[n]])})}};
const practiceView=()=>{
 if(Z.phase==='setup'){const p=pool().length;
  return `<div class="box panel"><h2 class="bt">範圍（可多選）</h2><div class="chips">${QSETS.map(q=>`<button class="chip" type="button" data-qset="${q.id}" aria-pressed="${Z.sel.has(q.id)}">${esc(q.t)}<span>${q.get().length}</span></button>`).join('')}</div>
  <h2 class="bt">題數</h2><div class="chips">${[10,20,50,0].map(n=>`<button class="chip" type="button" data-qn="${n}" aria-pressed="${Z.n===n}">${n?n+' 題':'全部'}</button>`).join('')}</div>
  <label class="auto"><input type="checkbox" id="qauto" ${Z.auto?'checked':''}> 答錯的題自動收藏</label>
  <button class="go" type="button" data-act="pstart" ${p?'':'disabled'}>開始練習（範圍內 ${p} 題）</button></div>`}
 if(Z.phase==='run'){const n=Z.list[Z.i],x=D.q[n],pk=Z.pick[n],ok=Object.entries(Z.pick).filter(([k,v])=>v===D.q[k].a).length;
  return `<div class="qzbar"><span class="num">${Z.i+1}<span style="color:var(--mute)"> / ${Z.list.length}</span></span><span>答對 <b class="num">${ok}</b></span><button class="ref" type="button" data-act="pquit">結束</button></div><div class="prog"><i style="width:${(Z.i/Z.list.length*100).toFixed(1)}%"></i></div>
  <article class="qz"><div class="no">${x.code||'#'+x.n}</div>${media(x)}<p class="stem">${esc(x.s)}</p>
  <div class="opts">${x.o.map((t,i)=>{const c=pk?(i+1===x.a?' right':(i+1===pk?' wrong':'')):'';return `<button class="opt${c}" type="button" data-pans="${i+1}" ${pk?'disabled':''}><b>${K[i]}</b>${esc(t)}</button>`}).join('')}</div>
  ${pk?`<div class="fb ${pk===x.a?'y':'n'}">${pk===x.a?'答對了':'答錯了，正確答案是 '+K[x.a-1]}</div>${CM.on?`<button class="cmt big" type="button" data-cmt="${x.n}">${IC.chat}看大家怎麼說${CM.counts[x.n]?`<span class="num">${CM.counts[x.n]}</span>`:''}</button>`:''}<div class="stick"><button class="go" type="button" data-act="pnext">${Z.i+1<Z.list.length?'下一題':'看結果'}</button></div>`:''}</article>`}
 const ans=Z.list.filter(n=>Z.pick[n]!==undefined),wrong=ans.filter(n=>Z.pick[n]!==D.q[n].a),ok=ans.length-wrong.length;
 return `<div class="box panel"><div class="score num">${ok}<small> / ${ans.length} 題答對</small></div><p class="intro">${ans.length?Math.round(ok/ans.length*100)+'%':''}${ans.length?'・已存入紀錄':''}</p>
 <div class="row">${wrong.length?`<button class="go" type="button" data-act="predo">只練答錯的 ${wrong.length} 題</button>`:''}<button class="go alt" type="button" data-act="pagain">同範圍再來一次</button><button class="go alt" type="button" data-act="psetup">換範圍</button></div></div>
 ${wrong.length?`<div class="grp"><h2>答錯的題</h2><span>${wrong.length} 題</span></div><div class="list">${wrong.map(n=>card(n,{review:true,pick:Z.pick[n]})).join('')}</div>`:''}`};

// ---------- 模擬考 ----------
const E={phase:'intro',list:[],pick:{},i:0,start:0,end:0,saved:false};
const VN=5;
const buildExam=()=>{const by={},BN=EN-VN;for(const x of Object.values(D.q))if(!x.vid)(by[x.arch]=by[x.arch]||[]).push(x.n);
 const keys=Object.keys(by),tot=Object.values(by).reduce((a,v)=>a+v.length,0);
 const raw=keys.map(k=>({k,v:BN*by[k].length/tot}));raw.forEach(r=>r.n=Math.floor(r.v));let left=BN-raw.reduce((a,r)=>a+r.n,0);
 raw.slice().sort((a,b)=>(b.v-b.n)-(a.v-a.n)).forEach(r=>{if(left>0){r.n++;left--}});
 const vids=shuffle(VQ.map(v=>v.n)).slice(0,VN);return [...shuffle(raw.flatMap(r=>shuffle(by[r.k].slice()).slice(0,r.n))),...vids]};
let tick=null;
const stopTick=()=>{if(tick){clearInterval(tick);tick=null}};
const startTick=()=>{stopTick();tick=setInterval(()=>{const t=$('etime');if(t)t.textContent=mmss((Date.now()-E.start)/1000);else stopTick()},1000)};
const examScore=()=>{const ok=E.list.filter(n=>E.pick[n]===D.q[n].a).length;return {ok,score:ok*(100/EN)}};
const startExam=()=>{E.list=buildExam();E.pick={};E.i=0;E.start=Date.now();E.end=0;E.saved=false;E.phase='run';if(route()!=='exam')location.hash='exam';else{render();toTop()}};
const submitExam=()=>{E.phase='done';E.end=Date.now();stopTick();const {ok,score}=examScore();
 const wrong=E.list.filter(n=>E.pick[n]!==D.q[n].a);
 if(!E.saved){E.saved=true;for(const n of E.list)mark(n,E.pick[n]===D.q[n].a);for(const n of wrong)star.add(n);saveStar();
  addHist({id:Date.now(),ts:Date.now(),mode:'exam',label:'模擬考 50 題',total:EN,answered:E.list.filter(n=>E.pick[n]!==undefined).length,correct:ok,score,secs:Math.round((E.end-E.start)/1000),wrong:wrong.map(n=>[n,E.pick[n]||0])})}
 render();toTop()};
const examView=()=>{
 if(E.phase==='intro')return `<div class="box panel"><h2 class="bt">模擬考規則</h2><ul class="rules"><li>50 題，每題 2 分，85 分及格（答對 43 題以上）。</li><li>跟正式考試一樣：45 題選擇題（依三大架構比例抽題）加最後 5 題危險感知影片題。</li><li>交卷前不顯示答案，可以前後跳題、改答案，影片可以重播。</li><li>答錯的題會進錯題本並自動收藏，成績存進紀錄。</li></ul><button class="go" type="button" data-act="estart">開始考試</button></div>`;
 if(E.phase==='run'){const n=E.list[E.i],x=D.q[n],pk=E.pick[n],done=E.list.filter(k=>E.pick[k]!==undefined).length;
  return `<div class="qzbar"><span class="num">${E.i+1}<span style="color:var(--mute)"> / ${EN}</span></span><span>已作答 <b class="num">${done}</b></span><span class="timer num" id="etime">${mmss((Date.now()-E.start)/1000)}</span><button class="ref" type="button" data-act="esubmit">交卷</button></div>
  <div class="grid">${E.list.map((k,j)=>`<button type="button" data-ej="${j}" class="${j===E.i?'cur ':''}${E.pick[k]!==undefined?'done':''}" aria-label="第${j+1}題">${j+1}</button>`).join('')}</div>
  <article class="qz">${x.vid?'<div class="no">影片題</div>':''}${media(x)}<p class="stem">${esc(x.s)}</p>
  <div class="opts">${x.o.map((t,i)=>`<button class="opt${pk===i+1?' sel':''}" type="button" data-eans="${i+1}"><b>${K[i]}</b>${esc(t)}</button>`).join('')}</div>
  <div class="stick"><button class="go alt" type="button" data-act="eprev" ${E.i===0?'disabled':''}>上一題</button>${E.i+1<EN?`<button class="go" type="button" data-act="enext">下一題</button>`:`<button class="go" type="button" data-act="esubmit">交卷</button>`}</div></article>`}
 const {ok,score}=examScore(),pass=score>=PASS,wrong=E.list.filter(n=>E.pick[n]!==D.q[n].a);
 return `<div class="box panel"><div class="score num">${score}<small> 分</small></div><span class="verdict ${pass?'pass':'fail'}">${pass?'及格':'不及格'}</span><p class="intro">答對 ${ok} / ${EN} 題・用時 ${mmss((E.end-E.start)/1000)}・已存入紀錄</p>
 <div class="grid">${E.list.map((k,j)=>`<button type="button" data-rgo="${k}" class="${E.pick[k]===D.q[k].a?'o':'x'}" aria-label="第${j+1}題">${j+1}</button>`).join('')}</div>
 <div class="row">${wrong.length?`<button class="go" type="button" data-act="ewrong">練習答錯的 ${wrong.length} 題</button>`:''}<button class="go alt" type="button" data-act="estart">再考一次</button><a class="go alt" href="#history">看紀錄</a></div></div>
 ${wrong.length?`<div class="grp"><h2>答錯與未作答</h2><span>${wrong.length} 題</span></div><div class="list">${wrong.map(n=>card(n,{review:true,pick:E.pick[n],unans:E.pick[n]===undefined})).join('')}</div>`:''}`};

// ---------- 我的 ----------
let openH=null;
const fmtDate=ts=>{const d=new Date(ts);return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`};
const histView=()=>{
 if(!hist.length)return `<div class="empty">還沒有紀錄。完成一次練習或模擬考後，成績會出現在這裡。</div>`;
 const ex=hist.filter(h=>h.mode==='exam'),last=ex.slice(0,12).reverse();
 const avg=ex.length?Math.round(ex.reduce((a,h)=>a+h.score,0)/ex.length):0,best=ex.length?Math.max(...ex.map(h=>h.score)):0;
 let html=`<div class="stats"><div class="panel"><b class="num">${ex.length}</b><small>模擬考次數</small></div><div class="panel"><b class="num">${ex.length?avg:'--'}</b><small>平均分數</small></div><div class="panel"><b class="num">${ex.length?best:'--'}</b><small>最高分</small></div></div>`;
 if(last.length)html+=`<div class="grp" style="margin-top:4px"><h2>最近模擬考</h2><span>虛線是 85 分及格線</span></div><div class="bars panel"><div class="pl" style="bottom:${8+0.85*80}px"></div>${last.map(h=>`<i class="${h.score>=PASS?'':'f'}" style="height:${Math.max(3,h.score/100*80)}px"><span>${h.score}</span></i>`).join('')}</div>`;
 html+=`<div class="grp"><h2>全部紀錄</h2><span>${hist.length} 筆，點一下看錯題</span></div><div class="hist">`;
 for(const h of hist){const isE=h.mode==='exam',val=isE?h.score:(h.answered?Math.round(h.correct/h.answered*100)+'%':'--'),fail=isE&&h.score<PASS;
  html+=`<button class="hi" type="button" data-hid="${h.id}" aria-expanded="${openH===h.id}"><b>${isE?'模擬考':'練習'}・${esc(h.label)}</b><span class="s${fail?' f':''}">${val}</span><small>${fmtDate(h.ts)}・答對 ${h.correct}/${h.answered}${h.total>h.answered?`（共 ${h.total} 題）`:''}・${mmss(h.secs)}</small></button>`;
  if(openH===h.id){const w=h.wrong.filter(([n])=>D.q[n]);html+=w.length?`<div class="row" style="margin:4px 0"><button class="go" type="button" data-act="hwrong" data-hw="${h.id}">練習這次錯的 ${w.length} 題</button></div><div class="list">${w.map(([n,p])=>card(n,{review:true,pick:p||undefined,unans:!p})).join('')}</div>`:'<div class="empty">這次全對。</div>'}}
 html+=`</div><div class="row" style="margin-top:18px"><button class="go alt" type="button" data-act="hclear">清除全部紀錄</button></div>`;
 return html};
const wrongView=()=>{const w=wrongList();
 if(!w.length)return `<div class="empty">錯題本是空的。練習或模擬考答錯的題會自動放進來，之後答對就會移出。</div>`;
 return `<p class="intro">最近一次答錯的題。重練時答對，就會從這裡移出。</p><div class="row" style="margin-bottom:8px"><button class="go" type="button" data-act="wpractice">練習錯題本（${w.length} 題）</button></div><div class="list">${w.map(n=>card(n,{review:true})).join('')}</div>`};
const starView=()=>{const s=[...star].filter(n=>D.q[n]).sort((a,b)=>a-b);
 if(!s.length)return `<div class="empty">還沒有收藏。在任何題目右上角點 ★ 就能收藏。</div>`;
 return `<div class="row" style="margin-bottom:8px"><button class="go" type="button" data-act="spractice">練習收藏題（${s.length} 題）</button></div><div class="list">${s.map(n=>card(n)).join('')}</div>`};
const aboutView=()=>`<div class="about panel"><p>這是非官方整理的學習網站，與交通部公路局無關。題目與答案取自公路局公告的汽車筆試題庫（115.5.29 版，115 年 6 月 30 日起適用），分類與重點整理為本站自行編寫，內容以官方最新題庫為準。</p><p>官方題庫下載：<a href="https://www.thb.gov.tw/News_Download.aspx?n=284&amp;sms=12823" target="_blank" rel="noopener noreferrer">交通部公路局 汽車題庫</a>。危險感知影片題取自公路局 115.6.5 版（10 題），影片版權屬公路局。</p><p>本站不收集個人資料，沒有帳號也沒有追蹤。收藏、錯題本與測驗紀錄都只存在你這台裝置的瀏覽器裡，清除瀏覽資料就會消失。</p></div>`;

// ---------- 對話框 ----------
const ask=(msg,okText,onOk)=>{const d=document.createElement('div');d.className='dlg';d.innerHTML=`<div role="dialog" aria-modal="true"><p></p><div class="row"><button class="go alt" type="button" data-x="0">取消</button><button class="go warn" type="button" data-x="1"></button></div></div>`;
 d.querySelector('p').textContent=msg;d.querySelector('[data-x="1"]').textContent=okText;
 d.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(e.target===d||b){d.remove();if(b&&b.dataset.x==='1')onOk()}});document.body.appendChild(d);d.querySelector('[data-x="1"]').focus()};

// ---------- 畫面 ----------
const toTop=()=>window.scrollTo({top:0});
const render=()=>{if(!D)return;
 const r=route(),R=ROUTES[r];
 const home=r==='home';$('back').hidden=home;$('logo').toggleAttribute('hidden',!home);
 $('htitle').textContent=home?'汽車筆試新制題庫':R.t;
 $('hsub').textContent=home?'1090 題＋10 影片題・非官方':(R.area==='bank'?secCount(R.sec)+' 題':(PAGE_SUB[r]||''));
 ctl.hidden=!(R.area==='bank'||R.area==='note');hideBtn.hidden=starBtn.hidden=R.area!=='bank';
 document.body.classList.toggle('hide',R.area==='bank'&&hideBtn.getAttribute('aria-pressed')==='true');
 if(r!=='exam'||E.phase!=='run')stopTick();
 if(r==='home')main.innerHTML=homeView();
 else if(R.area==='bank')main.innerHTML=bankView(R.sec);
 else if(r==='note-table')main.innerHTML=tableView();
 else if(r==='note-num')main.innerHTML=gridView(NUM);
 else if(r==='note-pun')main.innerHTML=gridView(PUN);
 else if(r==='practice')main.innerHTML=practiceView();
 else if(r==='exam'){main.innerHTML=examView();if(E.phase==='run'&&!tick)startTick()}
 else if(r==='history')main.innerHTML=histView();
 else if(r==='wrong')main.innerHTML=wrongView();
 else if(r==='star')main.innerHTML=starView();
 else main.innerHTML=aboutView();
};

// ---------- 跳到題目 ----------
let pend=null;
const headH=()=>document.querySelector('.head').offsetHeight;
const toPend=()=>{const n=pend;pend=null;const el=$('q-'+n);if(!el)return;const f=()=>window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-headH()-10);f();setTimeout(f,300);setTimeout(f,900);el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),2000)};
const go=n=>{const sid=where[n];if(!sid)return;qs.value='';starBtn.setAttribute('aria-pressed','false');pend=n;const h='bank-'+sid;if(route()!==h)location.hash=h;else{render();toPend()}};

// ---------- 事件 ----------
window.addEventListener('hashchange',()=>{render();if(pend)toPend();else toTop()});
let tmr;qs.addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(render,200)});
hideBtn.addEventListener('click',()=>{hideBtn.setAttribute('aria-pressed',hideBtn.getAttribute('aria-pressed')!=='true');render()});
starBtn.addEventListener('click',()=>{starBtn.setAttribute('aria-pressed',starBtn.getAttribute('aria-pressed')!=='true');render()});
main.addEventListener('click',e=>{const t=e.target;
 const cb=t.closest('[data-cmt]');if(cb){openComments(+cb.dataset.cmt);return}
 const g=t.closest('[data-go]');if(g){go(+g.dataset.go);return}
 const s=t.closest('[data-star]');if(s){const n=+s.dataset.star;star.has(n)?star.delete(n):star.add(n);s.setAttribute('aria-pressed',star.has(n));saveStar();return}
 const qset=t.closest('[data-qset]');if(qset){const id=qset.dataset.qset;Z.sel.has(id)?Z.sel.delete(id):Z.sel.add(id);store.set('drv-psel',[...Z.sel]);render();return}
 const qn=t.closest('[data-qn]');if(qn){Z.n=+qn.dataset.qn;render();return}
 if(t.id==='qauto'){Z.auto=t.checked;return}
 const pa=t.closest('[data-pans]');if(pa){const n=Z.list[Z.i];if(Z.pick[n]===undefined){Z.pick[n]=+pa.dataset.pans;const ok=Z.pick[n]===D.q[n].a;mark(n,ok);if(!ok&&Z.auto){star.add(n);saveStar()}render()}return}
 const ea=t.closest('[data-eans]');if(ea){E.pick[E.list[E.i]]=+ea.dataset.eans;render();return}
 const ej=t.closest('[data-ej]');if(ej){E.i=+ej.dataset.ej;render();return}
 const rg=t.closest('[data-rgo]');if(rg){const el=$('r-'+rg.dataset.rgo);if(el)window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY-headH()-10);return}
 const hi=t.closest('[data-hid]');if(hi){const id=+hi.dataset.hid;openH=openH===id?null:id;render();return}
 const a=t.closest('[data-act]');
 if(a){const act=a.dataset.act;
  if(act==='pstart'||act==='pagain'){const p=shuffle(pool());startPractice(Z.n?p.slice(0,Z.n):p,selLabel())}
  else if(act==='pnext'){if(Z.i+1<Z.list.length)Z.i++;else finishPractice();render();toTop()}
  else if(act==='pquit'){finishPractice();render()}
  else if(act==='predo')startPractice(shuffle(Z.list.filter(n=>Z.pick[n]!==undefined&&Z.pick[n]!==D.q[n].a)),'答錯重練')
  else if(act==='psetup'){Z.phase='setup';render()}
  else if(act==='mission'){const s=new Set([...QSETS[0].get(),...QSETS[1].get()]);startPractice(shuffle([...s]).slice(0,10),'今日任務')}
  else if(act==='theme')toggleTheme()
  else if(act==='estart')startExam()
  else if(act==='enext'){if(E.i+1<EN)E.i++;render();toTop()}
  else if(act==='eprev'){if(E.i>0)E.i--;render();toTop()}
  else if(act==='esubmit'){const left=E.list.filter(n=>E.pick[n]===undefined).length;if(left)ask(`還有 ${left} 題沒作答，確定要交卷嗎？`,'交卷',submitExam);else submitExam()}
  else if(act==='ewrong')startPractice(shuffle(E.list.filter(n=>E.pick[n]!==D.q[n].a)),'模擬考錯題')
  else if(act==='hwrong'){const h=hist.find(x=>x.id===+a.dataset.hw);if(h)startPractice(shuffle(h.wrong.map(w=>w[0]).filter(n=>D.q[n])),'紀錄錯題')}
  else if(act==='wpractice')startPractice(shuffle(wrongList()),'錯題本')
  else if(act==='spractice')startPractice(shuffle([...star].filter(n=>D.q[n])),'收藏題')
  else if(act==='hclear')ask('確定要清除全部測驗紀錄嗎？收藏和錯題本會保留。','清除',()=>{hist=[];store.set(HK,hist);openH=null;render()});
  return}
 const q=t.closest('.q');if(q&&!q.id.startsWith('r-')&&document.body.classList.contains('hide'))q.classList.toggle('open');
});

// ---------- 影片讀不到時，改成官方連結 ----------
document.addEventListener('error',e=>{const v=e.target;if(v&&v.tagName==='VIDEO'&&!v.dataset.failed){v.dataset.failed='1';const b=v.closest('.vbox');if(b)b.classList.add('nov')}},true);

// ---------- 留言 ----------
const CM={on:false,counts:{}};
const SITEKEY=(document.querySelector('meta[name="turnstile-sitekey"]')||{}).content||'';
const cmtBtn=n=>CM.on?`<button class="cmt" type="button" data-cmt="${n}" aria-label="留言">${IC.chat}${CM.counts[n]?`<span class="num">${CM.counts[n]}</span>`:''}</button>`:'';
const ago=ts=>{const s=(Date.now()-ts)/1000;if(s<60)return '剛剛';if(s<3600)return Math.floor(s/60)+' 分鐘前';if(s<86400)return Math.floor(s/3600)+' 小時前';if(s<86400*30)return Math.floor(s/86400)+' 天前';const d=new Date(ts);return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}`};
let tsLoad=null;
const loadTurnstile=()=>tsLoad||(tsLoad=new Promise((ok,no)=>{if(window.turnstile)return ok();const sc=document.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.async=true;sc.onload=()=>ok();sc.onerror=()=>{tsLoad=null;no()};document.head.appendChild(sc)}));
const reported=new Set(store.get('drv-reported',[]));
const openComments=n=>{const x=D.q[n];if(!x)return;
 const d=document.createElement('div');d.className='sheetwrap';
 d.innerHTML=`<div class="sheet panel" role="dialog" aria-modal="true" aria-label="留言"><div class="sh2"><b>${esc(x.code||'第 '+x.n+' 題')}・討論</b><button class="x" type="button" data-close aria-label="關閉">✕</button></div>
 <p class="sq"></p><div class="clist"><p class="intro">讀取中…</p></div>
 <form class="cform"><input id="cname" maxlength="20" placeholder="暱稱（可不填）" autocomplete="nickname"><textarea id="cbody" maxlength="300" rows="3" placeholder="分享你的記法或理解，最多 300 字。請勿留下網址或聯絡方式。" required></textarea><div class="ts"></div><div class="crow"><small class="cmsg"></small><span class="cnt num">0/300</span><button class="go" type="submit">送出</button></div></form>
 <p class="rule">留言公開可見，請友善討論。被檢舉 3 次會自動隱藏。</p></div>`;
 d.querySelector('.sq').textContent=x.s;
 const name=d.querySelector('#cname'),body=d.querySelector('#cbody'),msg=d.querySelector('.cmsg'),cnt=d.querySelector('.cnt'),list=d.querySelector('.clist'),form=d.querySelector('.cform');
 name.value=store.get('drv-name','');
 let token='',wid=null;
 const close=()=>{d.remove();document.body.classList.remove('noscroll');if(wid!==null&&window.turnstile)try{turnstile.remove(wid)}catch(e){}};
 d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))close();const r=e.target.closest('[data-rep]');if(r&&!r.disabled){const id=+r.dataset.rep;r.disabled=true;r.textContent='已檢舉';reported.add(id);store.set('drv-reported',[...reported]);fetch('/api/report',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id})}).catch(()=>{})}});
 d.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 body.addEventListener('input',()=>{cnt.textContent=body.value.length+'/300'});
 const paint=items=>{list.innerHTML=items.length?'':'<p class="intro">還沒有人留言，來當第一個吧。</p>';
  for(const c of items){const el=document.createElement('div');el.className='cm';el.innerHTML='<div class="cmh"><b></b><small></small><button class="rep" type="button"></button></div><p></p>';
   el.querySelector('b').textContent=c.name;el.querySelector('small').textContent=ago(c.ts);el.querySelector('p').textContent=c.body;
   const rb=el.querySelector('.rep');rb.dataset.rep=c.id;rb.textContent=reported.has(c.id)?'已檢舉':'檢舉';rb.disabled=reported.has(c.id);list.appendChild(el)}};
 let items=[];
 fetch('/api/comments?q='+n).then(r=>r.ok?r.json():Promise.reject()).then(j=>{items=j.items||[];paint(items)}).catch(()=>{list.innerHTML='<p class="intro">留言暫時讀不到，請稍後再試。</p>'});
 if(SITEKEY)loadTurnstile().then(()=>{wid=turnstile.render(d.querySelector('.ts'),{sitekey:SITEKEY,theme:isDark()?'dark':'light',callback:t=>{token=t},'expired-callback':()=>{token=''}})}).catch(()=>{msg.textContent='人機驗證載入失敗，請重新整理'});
 form.addEventListener('submit',e=>{e.preventDefault();const b=body.value.trim();if(b.length<2){msg.textContent='留言太短了';return}
  if(SITEKEY&&!token){msg.textContent='請先完成人機驗證';return}
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;msg.classList.remove('ok');msg.textContent='送出中…';store.set('drv-name',name.value.trim());
  fetch('/api/comments',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q:n,name:name.value,body:b,token})}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'送出失敗');return j})
  .then(j=>{items.unshift(j.item);paint(items);body.value='';cnt.textContent='0/300';msg.textContent='已送出';msg.classList.add('ok');CM.counts[n]=(CM.counts[n]||0)+1;document.querySelectorAll(`[data-cmt="${n}"]`).forEach(b=>{let s=b.querySelector('.num');if(!s){s=document.createElement('span');s.className='num';b.appendChild(s)}s.textContent=CM.counts[n]})})
  .catch(err=>{msg.textContent=err.message})
  .finally(()=>{btn.disabled=false;token='';if(wid!==null&&window.turnstile)try{turnstile.reset(wid)}catch(e){}})});
 document.body.appendChild(d);document.body.classList.add('noscroll');
};
const loadCounts=()=>fetch('/api/counts').then(r=>r.ok?r.json():Promise.reject()).then(j=>{if(j&&typeof j==='object'&&!j.error){CM.on=true;CM.counts=j;render()}}).catch(()=>{});

// ---------- 載入 ----------
fetch('data.json').then(r=>r.json()).then(d=>{D=d;for(const v of VQ)d.q[v.n]={...v,img:[],b:[],arch:'危險感知影片題',cat:'危險感知'};d.sections.splice(3,0,{id:'vid',t:'影片題',groups:[{t:'危險感知影片題',q:VQ.map(v=>v.n)}]});for(const s of d.sections)for(const g of s.groups)for(const n of g.q)where[n]=s.id;
 const h=(location.hash||'').slice(1);if(LEGACY[h])history.replaceState(null,'','#'+LEGACY[h]);render();loadCounts()}).catch(()=>{main.innerHTML='<div class="empty">題庫讀取失敗，請重新整理頁面。</div>'});
}
