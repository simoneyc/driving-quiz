{
// Comment admin page: the token is kept only in this tab (sessionStorage) and must be re-entered after closing it
const $=id=>document.getElementById(id);
const getTok=()=>{try{return sessionStorage.getItem('drv-admin')||''}catch(e){return ''}};
const setTok=t=>{try{t?sessionStorage.setItem('drv-admin',t):sessionStorage.removeItem('drv-admin')}catch(e){}};
const api=(method,body)=>fetch('/api/admin'+(method==='GET'?'?filter='+encodeURIComponent($('filter').value):''),{method,headers:{'authorization':'Bearer '+getTok(),'content-type':'application/json'},body:body?JSON.stringify(body):undefined}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('錯誤 '+r.status));return j});
const fmt=ts=>new Date(ts).toLocaleString('zh-TW',{hour12:false});
const load=()=>{if(!getTok())return;$('msg').textContent='讀取中…';
 api('GET').then(j=>{const list=$('list');list.textContent='';$('msg').textContent=`共 ${j.items.length} 則`;
  for(const c of j.items){const el=document.createElement('div');el.className='c'+(c.hidden?' h':'');
   el.innerHTML='<header><b></b><span></span><span></span><span></span></header><p></p><div class="row"></div>';
   const h=el.querySelectorAll('header span');el.querySelector('header b').textContent=c.name;h[0].textContent=(c.q>2000?'影片題 '+(c.q-2000):'第 '+c.q+' 題');h[1].textContent=fmt(c.ts);h[2].textContent=`檢舉 ${c.reports}${c.hidden?'・已隱藏':''}`;
   el.querySelector('p').textContent=c.body;
   const row=el.querySelector('.row');
   for(const [act,label] of [[c.hidden?'show':'hide',c.hidden?'恢復顯示':'隱藏'],['delete','刪除']]){const b=document.createElement('button');b.type='button';b.textContent=label;if(act==='delete')b.className='danger';
    b.addEventListener('click',()=>{if(act==='delete'&&b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='再按一次確定刪除';return}
     b.disabled=true;api('POST',{id:c.id,action:act}).then(load).catch(e=>{$('msg').textContent=e.message;b.disabled=false})});row.appendChild(b)}
   list.appendChild(el)}})
 .catch(e=>{$('msg').textContent=e.message;if(/權限/.test(e.message))setTok('')})};
$('login').addEventListener('submit',e=>{e.preventDefault();setTok($('tok').value.trim());$('tok').value='';load()});
$('reload').addEventListener('click',load);
$('filter').addEventListener('change',load);
$('logout').addEventListener('click',()=>{setTok('');$('list').textContent='';$('msg').textContent='已登出。'});
load();
}
