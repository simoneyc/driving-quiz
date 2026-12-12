// Apply the saved light/dark theme before first paint to avoid a flash
try{const t=localStorage.getItem('drv-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}
