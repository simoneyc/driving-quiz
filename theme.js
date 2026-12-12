// 在畫面出現前套用使用者選的深淺色，避免閃一下
try{const t=localStorage.getItem('drv-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}
