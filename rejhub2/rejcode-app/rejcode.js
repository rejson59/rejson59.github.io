/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   RejCode: edytor lokalny; projekty nie są wysyłane na serwer. */
(() => {
  'use strict';
  const KEY = 'rejcode.project.v1';
  const ACCOUNT_KEY = 'rejson_community_session_v1';
  const ACCOUNT_API = 'https://hzbqzfimtroixnldzjeq.supabase.co/rest/v1/rpc/';
  const ZIP_MAX_BYTES = 5_000_000, ZIP_MAX_FILES = 128, ZIP_MAX_FILE_BYTES = 500_000, ZIP_MAX_TOTAL_BYTES = 3_000_000, ZIP_MAX_RATIO = 200;
  const ACCOUNT_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh6YnF6ZmltdHJvaXhubGR6amVxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI1OTYzOTEsImV4cCI6MjEwODE3MjM5MX0.oeZWOaNd6p3wZBZQQu3QWjRHlrkxV_BFQRNSN-6YntE';
  const starter = {
    'index.html': '<!doctype html>\n<html lang="pl">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Mój pierwszy projekt</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <main class="card">\n    <span class="eyebrow">REJCODE STARTER</span>\n    <h1>Cześć, świecie! <span>✦</span></h1>\n    <p>To jest Twój mały projekt. Zmień kod i uruchom podgląd.</p>\n    <button id="hello">Kliknij mnie</button>\n    <p id="message" aria-live="polite"></p>\n  </main>\n  <script src="app.js"></script>\n</body>\n</html>\n',
    'style.css': 'body {\n  margin: 0;\n  min-height: 100vh;\n  display: grid;\n  place-items: center;\n  background: #111827;\n  color: #eef2ff;\n  font: 16px system-ui, sans-serif;\n}\n.card { max-width: 520px; padding: 48px; }\n.eyebrow { color: #8baaff; letter-spacing: .18em; font-size: 11px; }\nh1 { font-size: clamp(2rem, 8vw, 4rem); letter-spacing: -.06em; }\nh1 span { color: #86e0bd; }\nbutton { border: 0; border-radius: 9px; padding: 12px 18px; background: #9ab3ff; cursor: pointer; }\n',
    'app.js': "document.querySelector('#hello').addEventListener('click', () => {\n  document.querySelector('#message').textContent = 'Działa! ✨';\n  console.log('Przycisk działa.');\n});\n"
  };
  const $ = (id) => document.getElementById(id);
  const area = $('code-editor');
  const state = { files: {}, active: '', dirty: new Set(), editor: null, timer: 0, toastTimer: 0, opened: new Set(), project: 'Moj-projekt', suppressChange: false, cloud: {token:null, username:'', epoch:0, busy:false, dirty:false, rev:0, timer:0, activeId:null, updatedAt:null, activeName:'', projects:[]} };
  const safeName = (name) => String(name || '').replace(/\\/g, '/').split('/').filter((part) => part && part !== '.' && part !== '..').join('/').slice(0, 140);
  function safeProjectPath(raw, allowDirectory=false) {
    if(typeof raw!=='string'||!raw||raw.length>140||raw.includes('\\')||raw.startsWith('/')||/^[a-z]:/i.test(raw)||/[\u0000-\u001f\u007f]/.test(raw)) throw new Error('Archiwum zawiera niebezpieczną lub nieprawidłową ścieżkę pliku.');
    const directory=allowDirectory&&raw.endsWith('/'), clean=directory?raw.slice(0,-1):raw;
    const parts=clean.split('/');
    if(!clean||parts.some(part=>!part||part==='.'||part==='..'||part.startsWith('.')||/[<>:"|?*]/.test(part)||/[. ]$/.test(part)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part)||part.length>100)) throw new Error('Archiwum zawiera niebezpieczną lub nieprawidłową ścieżkę pliku.');
    return parts.join('/')+(directory?'/':'');
  }
  const fileMode = (name) => {
    const ext = name.split('.').pop().toLowerCase();
    return ({html:'htmlmixed', htm:'htmlmixed', css:'css', js:'javascript', mjs:'javascript', cjs:'javascript', json:'javascript', md:'markdown', markdown:'markdown', py:'python'})[ext] || 'text/plain';
  };
  function toast(text) {
    $('toast').textContent = text; $('toast').classList.add('is-visible');
    clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => $('toast').classList.remove('is-visible'), 2200);
  }
  function setStatus(text) { $('save-state').textContent = '●'; $('status-file').textContent = text; }
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({files:state.files, project:state.project, active:state.active}));
      state.dirty.clear(); drawTabs(); $('save-state').style.color = 'var(--rc-green)'; $('status-file').textContent = 'Zapisano lokalnie';
    } catch (_) { $('status-file').textContent = 'Brak miejsca na zapis'; toast('Nie udało się zapisać. Wyeksportuj projekt ZIP.'); }
  }
  function scheduleSave() {
    state.dirty.add(state.active); drawTabs(); $('save-state').style.color = '#e3c276'; $('status-file').textContent = 'Niezapisane zmiany';
    clearTimeout(state.timer); state.timer = setTimeout(persist, 450);
    scheduleCloudSave();
  }
  function syncEditor() { if (state.active && state.editor) state.files[state.active] = state.editor.getValue(); }
  function searchCurrent() {
    if (!state.editor) return;
    const q=window.prompt('Szukaj w bieżącym pliku'); if (!q) return;
    const cursor=state.editor.getSearchCursor(q,state.editor.getCursor());
    if(cursor.findNext()){state.editor.setSelection(cursor.from(),cursor.to());state.editor.focus();} else toast('Nie znaleziono tekstu');
  }
  function renderTree() {
    const tree = $('file-tree'); tree.replaceChildren();
    Object.keys(state.files).sort((a,b) => a.localeCompare(b)).forEach((name) => {
      const button = document.createElement('button'); button.type = 'button'; button.setAttribute('role','treeitem'); button.classList.toggle('is-active', name === state.active);
      const icon = document.createElement('span'); icon.className = 'rc-file-icon'; icon.textContent = name.endsWith('.html') ? '◇' : name.endsWith('.css') ? '◈' : name.endsWith('.js') ? '◉' : '·';
      button.append(icon, document.createTextNode(name)); button.addEventListener('click', () => openFile(name)); tree.append(button);
    });
    $('project-label').textContent = state.project.toUpperCase().slice(0, 24);
  }
  function drawTabs() {
    const tabs = $('tabs'); tabs.replaceChildren();
    [...state.opened].forEach((name) => {
      if (!(name in state.files)) { state.opened.delete(name); return; }
      const b = document.createElement('button'); b.className = 'rc-tab' + (name === state.active ? ' is-active' : ''); b.setAttribute('role','tab'); b.setAttribute('aria-selected', name === state.active ? 'true' : 'false');
      const label = document.createElement('span'); label.textContent = name.split('/').pop(); b.append(label);
      if (state.dirty.has(name)) { const dot = document.createElement('span'); dot.className = 'rc-dirty'; dot.textContent = '●'; b.append(dot); }
      b.addEventListener('click', () => openFile(name)); tabs.append(b);
    });
  }
  function openFile(name) {
    syncEditor(); state.active = name; state.opened.add(name); $('empty-editor').hidden = true;
    if (!state.editor) {
      state.editor = CodeMirror.fromTextArea(area, {lineNumbers:true, matchBrackets:true, autoCloseBrackets:true, indentUnit:2, tabSize:2, indentWithTabs:false, lineWrapping:false, mode:fileMode(name), theme:'default', extraKeys:{'Ctrl-S':saveNow,'Cmd-S':saveNow,'Ctrl-Enter':run,'Cmd-Enter':run,'Ctrl-F':searchCurrent,'Cmd-F':searchCurrent}});
      state.editor.on('change', () => { if (state.active && !state.suppressChange) { state.files[state.active] = state.editor.getValue(); scheduleSave(); } });
    }
    state.suppressChange=true; state.editor.setOption('mode', fileMode(name)); state.editor.setValue(state.files[name] || ''); state.editor.clearHistory(); state.editor.refresh(); state.suppressChange=false;
    $('breadcrumb').textContent = state.project + '  /  ' + name; $('status-lang').textContent = fileMode(name); renderTree(); drawTabs();
    setTimeout(() => state.editor && state.editor.refresh(), 40);
  }
  function saveNow() { syncEditor(); clearTimeout(state.timer); persist(); toast('Zapisano lokalnie'); }
  function addFile() {
    const name = safeName(window.prompt('Nazwa pliku, np. script.js'));
    if (!name) return;
    if (name in state.files) { toast('Taki plik już istnieje'); return; }
    state.files[name] = ''; openFile(name); saveNow();
  }
  function renameFile() {
    if(!state.active)return;
    syncEditor();const old=state.active,next=safeName(window.prompt('Nowa nazwa lub ścieżka pliku',old));
    if(!next||next===old)return;
    if(Object.prototype.hasOwnProperty.call(state.files,next)){toast('Plik o takiej nazwie już istnieje');return;}
    state.files[next]=state.files[old];delete state.files[old];
    state.opened.delete(old);state.opened.add(next);state.dirty.delete(old);state.active=next;
    state.suppressChange=true;state.editor.setOption('mode',fileMode(next));state.editor.setValue(state.files[next]);state.editor.clearHistory();state.suppressChange=false;
    $('breadcrumb').textContent=state.project+'  /  '+next;renderTree();drawTabs();scheduleSave();toast('Zmieniono nazwę pliku');
  }
  function deleteFile() {
    if(!state.active)return;
    if(Object.keys(state.files).length<2){toast('Zostaw co najmniej jeden plik w projekcie');return;}
    const old=state.active;if(!window.confirm('Usunąć plik „'+old+'” z projektu?'))return;
    syncEditor();delete state.files[old];state.opened.delete(old);state.dirty.delete(old);
    const next=Object.keys(state.files).sort((a,b)=>a.localeCompare(b))[0];state.active=next;state.opened.add(next);
    state.suppressChange=true;state.editor.setOption('mode',fileMode(next));state.editor.setValue(state.files[next]);state.editor.clearHistory();state.suppressChange=false;
    $('breadcrumb').textContent=state.project+'  /  '+next;renderTree();drawTabs();scheduleSave();toast('Usunięto plik');
  }
  function setProject(files, project, keepCloud=false) {
    if(!keepCloud){clearTimeout(state.cloud.timer);state.cloud.activeId=null;state.cloud.updatedAt=null;state.cloud.activeName='';state.cloud.dirty=false;}
    const clean = {}; let total=0;
    Object.entries(files).slice(0,128).forEach(([raw, value]) => {
      const name=safeName(raw);
      if (name && typeof value === 'string' && value.length < 1_000_000 && !name.split('/').some(p => p.startsWith('.'))) {
        total+=value.length*2; if(total>3_000_000) throw new Error('Projekt przekracza limit 3 MB.'); clean[name]=value;
      }
    });
    if (!Object.keys(clean).length) throw new Error('Projekt nie zawiera plików tekstowych.');
    state.files=clean; state.project=(project||'Moj-projekt').replace(/[^\p{L}\p{N}._ -]/gu,'').slice(0,32)||'Moj-projekt'; state.opened=new Set(); state.active=''; state.dirty.clear();
    if (state.editor) { state.editor.toTextArea(); state.editor=null; }
    $('empty-editor').hidden=false; renderTree(); drawTabs(); persist();
    openFile(Object.keys(clean).find(n=>n.toLowerCase()==='index.html') || Object.keys(clean)[0]);
    if(!keepCloud&&state.cloud.token){cloudControls();cloudStatus('Projekt lokalny. Użyj „Zapisz projekt na koncie”, aby utworzyć osobną kopię synchronizowaną.');}
    $('welcome').scrollIntoView({behavior:'smooth',block:'nearest'}); toast('Projekt gotowy');
  }
  function projectName() { return state.project.replace(/[^\p{L}\p{N}._-]/gu,'-') || 'rejcode-projekt'; }
  function run() {
    syncEditor(); clearTimeout(state.timer); persist();
    const htmlName = Object.keys(state.files).find(n => n.toLowerCase()==='index.html') || Object.keys(state.files).find(n => /\.html?$/i.test(n));
    let html = htmlName ? state.files[htmlName] : '';
    if (htmlName) {
      const base = htmlName.includes('/') ? htmlName.slice(0, htmlName.lastIndexOf('/') + 1) : '';
      const resolve = (name) => {
        const cleanName=name.split(/[?#]/,1)[0];
        const parts = (cleanName.startsWith('/') ? cleanName.slice(1) : base + cleanName).split('/'); const out = [];
        parts.forEach(part => { if (part === '..') out.pop(); else if (part && part !== '.') out.push(part); });
        return out.join('/');
      };
      html = html.replace(/<link\b([^>]*\brel\s*=\s*["']stylesheet["'][^>]*)>/gi, (tag, attrs) => {
        const match = attrs.match(/\bhref\s*=\s*(["'])(.*?)\1/i); if (!match || /^(?:[a-z]+:|\/\/|#|data:)/i.test(match[2])) return tag;
        const source = state.files[resolve(match[2])]; return typeof source === 'string' ? '<style>' + source.replace(/<\/style/gi, '<\\/style') + '</style>' : tag;
      });
      html = html.replace(/<script\b([^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*)>\s*<\/script\s*>/gi, (tag, attrs, src) => {
        if (/^(?:[a-z]+:|\/\/|#|data:)/i.test(src)) return tag;
        const source = state.files[resolve(src)]; return typeof source === 'string' ? '<script>' + source.replace(/<\/script/gi, '<\\/script') + '</script>' : tag;
      });
    }
    if (!html) {
      const js = Object.entries(state.files).find(([n]) => /\.(m?js|cjs)$/i.test(n));
      const css = Object.entries(state.files).find(([n]) => /\.css$/i.test(n));
      const python=Object.keys(state.files).some(name=>/\.py$/i.test(name));
      html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><div id="app"></div>' + (css ? '<style>'+css[1].replace(/<\/style/gi,'<\\/style')+'</style>' : '') + (js ? '<script>'+js[1].replace(/<\/script/gi,'<\\/script')+'<\/script>' : python ? '<p>Podgląd uruchamia HTML i JavaScript. Python możesz edytować, ale do jego wykonania potrzebny jest interpreter.</p>' : '<p>Dodaj plik HTML lub JavaScript.</p>');
    }
    const bridge = '<script>(function(){var send=function(type,args){try{parent.postMessage({type:"rejcode-output",args:Array.from(args).map(function(v){try{return typeof v==="string"?v:JSON.stringify(v)}catch(e){return String(v)}})},"*")}catch(e){}};["log","info","warn","error"].forEach(function(k){var old=console[k];console[k]=function(){send(k,arguments);old.apply(console,arguments)}});window.addEventListener("error",function(e){send("error",[e.message])});})();<\/script>';
    if (/<\/body\s*>/i.test(html)) html=html.replace(/<\/body\s*>/i, bridge+'</body>'); else html += bridge;
    const preview=$('preview'); preview.srcdoc=html;
    $('output').textContent='Podgląd uruchomiony. Logi z JavaScript pojawią się tutaj.'; showPanel('preview'); toast('Uruchomiono podgląd');
  }
  function showPanel(which) {
    const preview=which==='preview'; $('preview-pane').hidden=!preview; $('terminal-pane').hidden=preview;
    document.querySelectorAll('[data-panel]').forEach(b=>b.classList.toggle('is-selected',b.dataset.panel===which));
  }
  function exportZip() {
    syncEditor(); saveNow();
    try { const bytes=projectZip(); if(bytes.length>ZIP_MAX_BYTES)throw new Error('Archiwum przekracza limit 5 MB.'); const blob=new Blob([bytes],{type:'application/zip'}); download(blob,projectName()+'.zip'); }
    catch (_) { toast('Nie udało się spakować projektu'); }
  }
  function download(blob,name) { const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000); }
  function accountSession() {
    try { const value=JSON.parse(localStorage.getItem(ACCOUNT_KEY)||'null'); return value&&typeof value.token==='string'&&value.token.length>=16?value:null; } catch (_) { return null; }
  }
  async function accountRpc(name, body, token, retries=0) {
    let last;
    for(let attempt=0;attempt<=retries;attempt++) {
      try {
        const response=await fetch(ACCOUNT_API+name,{method:'POST',cache:'no-store',headers:{apikey:ACCOUNT_ANON,Authorization:'Bearer '+ACCOUNT_ANON,'Content-Type':'application/json'},body:JSON.stringify(Object.assign({p_token:token},body||{}))});
        const data=await response.json().catch(()=>null);
        if(!response.ok) throw new Error(data&&data.message||'Nie udało się połączyć z kontem.');
        return data;
      } catch(error) { last=error; if(attempt<retries) await new Promise(resolve=>setTimeout(resolve,350*(attempt+1))); }
    }
    throw last||new Error('Nie udało się połączyć z kontem.');
  }
  function cloudStatus(message) { $('cloud-status').textContent=message; }
  function cloudControls() {
    const connected=!!state.cloud.token;
    $('cloud-login').hidden=connected; $('cloud-profile').hidden=!connected; $('cloud-refresh').hidden=!connected;
    $('cloud-save').disabled=!connected||state.cloud.busy;
    $('cloud-save').textContent=state.cloud.activeId?'Synchronizuj zmiany':'Zapisz projekt na koncie';
    $('cloud-save').setAttribute('aria-label',state.cloud.activeId?'Synchronizuj bieżący projekt z kontem':'Zapisz bieżący projekt na koncie');
  }
  function renderCloudProjects() {
    const list=$('cloud-projects'); list.replaceChildren();
    const projects=state.cloud.projects.filter(item=>item&&item.kind==='file'&&typeof item.title==='string'&&item.title.startsWith('RejCode - ')&&item.title.toLowerCase().endsWith('.zip'));
    list.hidden=!state.cloud.token;
    if(!projects.length&&state.cloud.token){const empty=document.createElement('span');empty.className='rc-cloud-item';empty.textContent='Brak projektów w chmurze — użyj „Zapisz projekt na koncie”.';list.append(empty);return;}
    projects.forEach(item=>{
      const row=document.createElement('div');row.className='rc-cloud-item'+(item.id===state.cloud.activeId?' is-current':'');
      const label=document.createElement('span');label.textContent=item.title.slice(10,-4)+' · '+new Date(item.updated_at).toLocaleDateString('pl-PL');
      const open=document.createElement('button');open.type='button';open.textContent=item.id===state.cloud.activeId?'Otwarty':'Otwórz';open.addEventListener('click',()=>loadCloudProject(item));
      const remove=document.createElement('button');remove.type='button';remove.className='rc-cloud-delete';remove.textContent='Usuń';remove.setAttribute('aria-label','Usuń projekt '+item.title.slice(10,-4)+' z konta');remove.addEventListener('click',()=>deleteCloudProject(item));
      row.append(label,open,remove);list.append(row);
    });
  }
  async function refreshCloudProjects(token=state.cloud.token, epoch=state.cloud.epoch) {
    if(!token)return;
    try {
      const data=await accountRpc('rejsejf_list',{},token,2);
      if(epoch!==state.cloud.epoch||token!==state.cloud.token)return;
      if(!Array.isArray(data))throw new Error('Nieprawidłowa odpowiedź magazynu konta.');
      state.cloud.projects=data;renderCloudProjects();
      if(state.cloud.activeId&&!data.some(x=>x.id===state.cloud.activeId)){state.cloud.activeId=null;state.cloud.updatedAt=null;state.cloud.activeName='';state.cloud.dirty=false;cloudControls();}
      cloudStatus('Zalogowano jako '+state.cloud.username+'. Projekty są dostępne na tym koncie; RejSejf ma limit 25 MiB na konto.');
    } catch(error) { if(epoch===state.cloud.epoch){cloudStatus('Nie udało się pobrać listy projektów: '+error.message+' Możesz ponowić próbę.');} }
  }
  async function verifyAccount() {
    const epoch=++state.cloud.epoch, session=accountSession();
    clearTimeout(state.cloud.timer);state.cloud.busy=false;
    state.cloud.token=null;state.cloud.username='';state.cloud.projects=[];state.cloud.activeId=null;state.cloud.updatedAt=null;state.cloud.activeName='';state.cloud.dirty=false;
    renderCloudProjects();cloudControls();
    if(!session){cloudStatus('Zaloguj się, aby przenosić projekty między urządzeniami. Projekt trafia jako prywatne archiwum ZIP do RejSejfu (do 5 MiB na projekt; limit konta 25 MiB). Nie jest szyfrowany end-to-end.');return;}
    cloudStatus('Sprawdzam konto…');
    try {
      const result=await accountRpc('community_whoami',{},session.token,2);
      if(epoch!==state.cloud.epoch)return;
      const current=accountSession();if(!current||current.token!==session.token){verifyAccount();return;}
      if(!result||typeof result.username!=='string'||!result.username){cloudStatus('Sesja wygasła. Zaloguj się ponownie.');return;}
      state.cloud.token=session.token;state.cloud.username=result.username;cloudControls();
      await refreshCloudProjects(session.token,epoch);
    } catch(error) { if(epoch===state.cloud.epoch){cloudStatus('Nie można potwierdzić konta teraz: '+error.message);$('cloud-login').hidden=false;} }
  }
  function openAccountLogin() {
    try { sessionStorage.setItem('rejson_account_return_v1',JSON.stringify({path:'/rejcode',at:Date.now()})); } catch (_) {}
    location.assign('/logowanie?powrot=1');
  }
  function projectZip() {
    syncEditor();
    assertProjectLimits(state.files);
    return fflate.zipSync(Object.fromEntries(Object.entries(state.files).map(([name,text])=>[name,fflate.strToU8(text)])),{level:6});
  }
  function bytesToBase64(bytes) {
    let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+32768,bytes.length)));
    return btoa(binary);
  }
  function base64ToBytes(value) {
    if(typeof value!=='string'||value.length>6_666_668)throw new Error('Archiwum projektu jest nieprawidłowe lub za duże.');
    const binary=atob(value),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;
  }
  function scheduleCloudSave() {
    if(!state.cloud.token||!state.cloud.activeId)return;
    state.cloud.dirty=true;state.cloud.rev++;cloudStatus('Niezsynchronizowane zmiany — zapis do konta za chwilę…');
    clearTimeout(state.cloud.timer);state.cloud.timer=setTimeout(()=>saveCloudProject(true),1600);
  }
  async function saveCloudProject(automatic=false) {
    const token=state.cloud.token,epoch=state.cloud.epoch,revision=state.cloud.rev;
    if(!token){cloudStatus('Najpierw zaloguj się na konto RejHub.');return;}
    if(state.cloud.busy){if(automatic){clearTimeout(state.cloud.timer);state.cloud.timer=setTimeout(()=>saveCloudProject(true),700);}return;}
    if(!state.cloud.activeId&&!automatic) {
      if(!window.confirm('Zapiszę kopię ZIP projektu „'+state.project+'” na Twoim koncie RejHub. Będzie widoczna w RejSejf i dostępna na innych urządzeniach. Pliki nie są szyfrowane end-to-end. Kontynuować?'))return;
    }
    try {
      clearTimeout(state.timer);syncEditor();persist();
      const zip=projectZip();if(zip.length>5_242_880)throw new Error('Archiwum przekracza limit RejSejfu: 5 MiB na projekt.');
      const content=bytesToBase64(zip),name=state.cloud.activeName||state.project;
      state.cloud.busy=true;cloudControls();cloudStatus('Synchronizuję „'+name+'”…');
      const result=await accountRpc('rejcode_project_save',{p_id:state.cloud.activeId,p_updated:state.cloud.updatedAt,p_project_name:name,p_content:content},token,0);
      if(epoch!==state.cloud.epoch||token!==state.cloud.token)return;
      if(!result||typeof result.id!=='string'||typeof result.updated_at!=='string')throw new Error('Nieprawidłowa odpowiedź zapisu.');
      state.cloud.activeId=result.id;state.cloud.updatedAt=result.updated_at;state.cloud.activeName=name;state.cloud.dirty=state.cloud.rev!==revision;
      await refreshCloudProjects(token,epoch);if(epoch===state.cloud.epoch){cloudStatus(state.cloud.dirty?'Nowe zmiany czekają na kolejną synchronizację.':'Zsynchronizowano „'+name+'” z kontem. Ostatni zapis: '+new Date(result.updated_at).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})+'.');if(state.cloud.dirty){clearTimeout(state.cloud.timer);state.cloud.timer=setTimeout(()=>saveCloudProject(true),300);}}
      toast('Projekt zsynchronizowano z kontem');
    } catch(error) {
      if(epoch===state.cloud.epoch){state.cloud.dirty=!!state.cloud.activeId;cloudStatus('Nie udało się zsynchronizować: '+error.message+' Lokalna kopia pozostaje zapisana.');}
    } finally { if(epoch===state.cloud.epoch){state.cloud.busy=false;cloudControls();} }
  }
  async function loadCloudProject(item) {
    const token=state.cloud.token,epoch=state.cloud.epoch;
    if(!token||!item||!item.id)return;
    if(!window.confirm('Otworzyć „'+item.title.slice(10,-4)+'” z konta? Bieżący projekt lokalny zostanie zastąpiony. Upewnij się, że nie ma w nim niesynchronizowanych zmian.'))return;
    clearTimeout(state.cloud.timer);state.cloud.dirty=false;state.cloud.busy=true;cloudControls();cloudStatus('Pobieram projekt z konta…');
    try {
      const data=await accountRpc('rejsejf_get',{p_id:item.id},token,2);if(epoch!==state.cloud.epoch||token!==state.cloud.token)return;
      if(!data||data.kind!=='file'||!data.title.startsWith('RejCode - ')||!data.title.toLowerCase().endsWith('.zip'))throw new Error('To nie jest archiwum RejCode.');
      const bytes=base64ToBytes(data.content);
      const files=safeUnzip(bytes);
      setProject(files,data.title.slice(10,-4),true);state.cloud.activeId=data.id;state.cloud.updatedAt=data.updated_at;state.cloud.activeName=data.title.slice(10,-4);state.cloud.dirty=false;
      renderCloudProjects();cloudControls();cloudStatus('Otworzono „'+state.cloud.activeName+'”. Zmiany będą synchronizowane automatycznie.');
    } catch(error) { if(epoch===state.cloud.epoch)cloudStatus('Nie udało się otworzyć projektu: '+error.message); }
    finally { if(epoch===state.cloud.epoch){state.cloud.busy=false;cloudControls();} }
  }
  async function deleteCloudProject(item) {
    const token=state.cloud.token,epoch=state.cloud.epoch;
    if(!token||!item||!window.confirm('Usunąć „'+item.title.slice(10,-4)+'” z konta? Nie można tego cofnąć.'))return;
    state.cloud.busy=true;cloudControls();
    try {
      const result=await accountRpc('rejsejf_delete',{p_id:item.id},token,0);if(epoch!==state.cloud.epoch||token!==state.cloud.token)return;
      if(result!==true)throw new Error('Projektu nie znaleziono na koncie.');
      if(item.id===state.cloud.activeId){state.cloud.activeId=null;state.cloud.updatedAt=null;state.cloud.activeName='';state.cloud.dirty=false;}
      await refreshCloudProjects(token,epoch);toast('Projekt usunięto z konta');
    } catch(error) { if(epoch===state.cloud.epoch)cloudStatus('Nie udało się usunąć projektu: '+error.message); }
    finally { if(epoch===state.cloud.epoch){state.cloud.busy=false;cloudControls();} }
  }
  function checkZipSize(bytes) {
    if(!(bytes instanceof Uint8Array)||bytes.length<22||bytes.length>ZIP_MAX_BYTES) throw new Error('ZIP musi mieć maksymalnie 5 MB.');
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    let end=-1;
    for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65_557);i--) {
      if(view.getUint32(i,true)===0x06054b50&&i+22+view.getUint16(i+20,true)===bytes.length){end=i;break;}
    }
    if(end<0) throw new Error('Nie znaleziono poprawnego katalogu ZIP.');
    if(view.getUint16(end+4,true)!==0||view.getUint16(end+6,true)!==0||view.getUint16(end+8,true)!==view.getUint16(end+10,true)) throw new Error('Wieloczęściowe archiwa ZIP nie są obsługiwane.');
    const count=view.getUint16(end+10,true),centralSize=view.getUint32(end+12,true),offset=view.getUint32(end+16,true);
    if(count>ZIP_MAX_FILES||count===0xffff||centralSize===0xffffffff||offset===0xffffffff) throw new Error('ZIP zawiera zbyt wiele plików lub używa nieobsługiwanego formatu.');
    const centralEnd=offset+centralSize;
    if(centralEnd<offset||centralEnd>end) throw new Error('Uszkodzony katalog ZIP.');
    let pos=offset,total=0; const localOffsets=new Set(),seenNames=new Set(),entries=[];
    for(let i=0;i<count;i++) {
      if(pos+46>centralEnd||view.getUint32(pos,true)!==0x02014b50) throw new Error('Uszkodzony katalog ZIP.');
      const flags=view.getUint16(pos+8,true),method=view.getUint16(pos+10,true),compressed=view.getUint32(pos+20,true),expanded=view.getUint32(pos+24,true);
      const nameLen=view.getUint16(pos+28,true),extraLen=view.getUint16(pos+30,true),commentLen=view.getUint16(pos+32,true),localOffset=view.getUint32(pos+42,true);
      const allowedFlags=0x0808|(method===8?0x0006:0);
      if(!nameLen||nameLen>512||(flags&~allowedFlags)||![0,8].includes(method)||expanded===0xffffffff||compressed===0xffffffff||localOffset===0xffffffff) throw new Error('ZIP jest zaszyfrowany lub używa nieobsługiwanego formatu.');
      const next=pos+46+nameLen+extraLen+commentLen;
      if(next>centralEnd||localOffsets.has(localOffset)||localOffset+30>offset||view.getUint32(localOffset,true)!==0x04034b50) throw new Error('Uszkodzony katalog ZIP.');
      const nameBytes=bytes.subarray(pos+46,pos+46+nameLen);
      if(!(flags&0x0800)&&nameBytes.some(byte=>byte>0x7f)) throw new Error('ZIP używa nieobsługiwanej nazwy pliku.');
      let rawName;
      try { rawName=typeof TextDecoder==='function'?new TextDecoder('utf-8',{fatal:true}).decode(nameBytes):fflate.strFromU8(nameBytes); } catch (_) { throw new Error('ZIP zawiera nazwę pliku w nieprawidłowym kodowaniu.'); }
      const name=safeProjectPath(rawName,true),directory=name.endsWith('/'),key=directory?name.slice(0,-1):name;
      if(seenNames.has(key)) throw new Error('ZIP zawiera powtórzoną ścieżkę pliku.');
      seenNames.add(key);
      localOffsets.add(localOffset);
      const localFlags=view.getUint16(localOffset+6,true),localMethod=view.getUint16(localOffset+8,true),localNameLen=view.getUint16(localOffset+26,true),localExtraLen=view.getUint16(localOffset+28,true),dataStart=localOffset+30+localNameLen+localExtraLen;
      if(localFlags!==flags||localMethod!==method||localNameLen!==nameLen||dataStart+compressed>offset) throw new Error('Uszkodzone dane pliku w ZIP.');
      for(let j=0;j<nameLen;j++) if(bytes[localOffset+30+j]!==nameBytes[j]) throw new Error('Nazwy plików w ZIP nie są zgodne.');
      if(method===0&&compressed!==expanded) throw new Error('Rozmiar wpisu ZIP jest niespójny.');
      if(directory&&expanded!==0) throw new Error('Nieprawidłowy wpis katalogu w ZIP.');
      if(expanded>ZIP_MAX_FILE_BYTES) throw new Error('Plik w ZIP przekracza limit 500 KB.');
      total+=expanded;
      if(total>ZIP_MAX_TOTAL_BYTES) throw new Error('Projekt ZIP przekracza limit 3 MB po rozpakowaniu.');
      if(expanded>65_536&&(!compressed||expanded/compressed>ZIP_MAX_RATIO)) throw new Error('ZIP ma podejrzanie wysoki współczynnik kompresji.');
      entries.push({name,directory,method,compressed,expanded,dataStart});
      pos=next;
    }
    if(pos!==centralEnd) throw new Error('Nieprawidłowy lub rozszerzony katalog ZIP.');
    return entries;
  }
  function safeUnzip(bytes) {
    const entries=checkZipSize(bytes),files={}; let total=0;
    for(const entry of entries) {
      if(entry.directory) continue;
      let data;
      if(entry.method===0) data=bytes.subarray(entry.dataStart,entry.dataStart+entry.compressed);
      else {
        let expanded=0; const chunks=[];
        const inflater=new fflate.Inflate({},(chunk)=>{
          if(!chunk||!chunk.length)return;
          expanded+=chunk.length;
          if(expanded>ZIP_MAX_FILE_BYTES) throw new Error('Rzeczywisty rozmiar pliku ZIP przekracza limit 500 KB.');
          chunks.push(new Uint8Array(chunk));
        });
        const chunkSize=64,end=entry.dataStart+entry.compressed;
        for(let pos=entry.dataStart;pos<end;pos+=chunkSize) inflater.push(bytes.subarray(pos,Math.min(end,pos+chunkSize)),Math.min(end,pos+chunkSize)===end);
        if(entry.compressed===0) throw new Error('Pusty strumień DEFLATE w ZIP.');
        if(expanded!==entry.expanded) throw new Error('Rozmiar rozpakowanego pliku nie zgadza się z katalogiem ZIP.');
        data=new Uint8Array(expanded);let offset=0;
        for(const part of chunks){data.set(part,offset);offset+=part.length;}
      }
      if(data.length!==entry.expanded||data.length>ZIP_MAX_FILE_BYTES) throw new Error('Rozmiar rozpakowanego pliku nie zgadza się z katalogiem ZIP.');
      total+=data.length;
      if(total>ZIP_MAX_TOTAL_BYTES) throw new Error('Projekt ZIP przekracza limit 3 MB po rozpakowaniu.');
      const text=fflate.strFromU8(data);
      if(!text.includes('\u0000')) files[entry.name]=text;
    }
    if(!Object.keys(files).length) throw new Error('ZIP nie zawiera plików tekstowych do edycji.');
    return files;
  }
  function assertProjectLimits(files) {
    const names=Object.keys(files);
    if(names.length>ZIP_MAX_FILES) throw new Error('Projekt przekracza limit 128 plików.');
    let total=0;
    for(const name of names) {
      safeProjectPath(name,false);
      const value=files[name];
      if(typeof value!=='string') throw new Error('Projekt zawiera nieprawidłową zawartość pliku.');
      const size=value.length*2;
      if(size>ZIP_MAX_FILE_BYTES) throw new Error('Plik przekracza limit 500 KB.');
      total+=size;
      if(total>ZIP_MAX_TOTAL_BYTES) throw new Error('Projekt przekracza limit 3 MB po rozpakowaniu.');
    }
  }
  function importZip(file) {
    if (!file || file.size > ZIP_MAX_BYTES) { toast('ZIP może mieć maksymalnie 5 MB'); return; }
    file.arrayBuffer().then(buf => {
      const files=safeUnzip(new Uint8Array(buf));
      setProject(files,file.name.replace(/\.zip$/i,''));
    }).catch(e=>toast(e.message||'Nie udało się odczytać ZIP'));
  }
  function importFiles(list) {
    const selected=Array.from(list||[]);
    if(selected.length>ZIP_MAX_FILES){toast('Możesz dodać maksymalnie 128 plików naraz');return;}
    let total=0;const names=new Set();
    try {
      for(const file of selected) {
        if(file.size>ZIP_MAX_FILE_BYTES)throw new Error('Pojedynczy plik może mieć maksymalnie 500 KB.');
        total+=file.size;if(total>ZIP_MAX_TOTAL_BYTES)throw new Error('Łączny rozmiar dodawanych plików nie może przekroczyć 3 MB.');
        const name=safeProjectPath(file.webkitRelativePath||file.name,false);
        if(names.has(name))throw new Error('Wybrane pliki zawierają powtórzoną ścieżkę.');
        names.add(name);
      }
    } catch(error) { toast(error.message);return; }
    const files={...state.files};
    Promise.all(selected.map(file=>file.text().then(text=>{const name=safeProjectPath(file.webkitRelativePath||file.name,false);if(!name.split('/').some(part=>part.startsWith('.')))files[name]=text;})))
      .then(()=>setProject(files,state.project)).catch(e=>toast(e.message||'Nie udało się dodać plików'));
  }
  function clearProject() { if (!window.confirm('Usunąć zapisany lokalnie projekt RejCode?')) return; localStorage.removeItem(KEY); setProject(starter,'Moj-projekt'); toast('Projekt wyczyszczono'); }
  function load() {
    try { const saved=JSON.parse(localStorage.getItem(KEY)); if(saved && saved.files && typeof saved.files==='object' && Object.keys(saved.files).length){state.files=saved.files;state.project=saved.project||'Moj-projekt';} else state.files={...starter}; }
    catch (_) { state.files={...starter}; }
    renderTree(); openFile(Object.keys(state.files).find(n=>n.toLowerCase()==='index.html') || Object.keys(state.files)[0]);
  }
  $('new-project').addEventListener('click',()=>{if(window.confirm('Utworzyć nowy projekt? Bieżący lokalny projekt zostanie zastąpiony.'))setProject(starter,'Moj-projekt');});
  $('empty-new').addEventListener('click',addFile); $('add-file').addEventListener('click',addFile);
  $('open-project').addEventListener('click',()=>{if(window.confirm('Wczytanie ZIP zastąpi bieżący projekt. Dla bezpieczeństwa: archiwum do 5 MB, maks. 128 wpisów, 500 KB na plik i 3 MB łącznie po rozpakowaniu. Kontynuować?'))$('zip-input').click();}); $('zip-input').addEventListener('change',e=>{importZip(e.target.files[0]);e.target.value='';});
  $('import-files').addEventListener('click',()=>$('files-input').click()); $('activity-upload').addEventListener('click',()=>$('files-input').click()); $('files-input').addEventListener('change',e=>{importFiles(e.target.files);e.target.value='';});
  $('export-zip').addEventListener('click',exportZip); $('rename-file').addEventListener('click',renameFile); $('delete-file').addEventListener('click',deleteFile); $('save-file').addEventListener('click',saveNow); $('run-code').addEventListener('click',run); $('refresh-preview').addEventListener('click',run); $('clear-project').addEventListener('click',clearProject);
  document.querySelectorAll('[data-panel]').forEach(b=>b.addEventListener('click',()=>showPanel(b.dataset.panel)));
  $('close-panel').addEventListener('click',()=>{const panel=$('bottom-panel');panel.hidden=!panel.hidden;}); $('activity-search').addEventListener('click',searchCurrent);
  document.addEventListener('keydown',event=>{if(event.target.closest?.('.CodeMirror')||!(event.ctrlKey||event.metaKey))return;const key=event.key.toLowerCase();if(key==='s'){event.preventDefault();saveNow();}else if(key==='enter'){event.preventDefault();run();}else if(key==='f'){event.preventDefault();searchCurrent();}});
  window.addEventListener('message',event=>{if(event.source!==$('preview').contentWindow||!event.data||event.data.type!=='rejcode-output')return;const line='['+event.data.args?.join(' ')+']';$('output').textContent=($('output').textContent+'\n'+line).slice(-6000);});
  $('cloud-login').addEventListener('click',openAccountLogin); $('cloud-refresh').addEventListener('click',verifyAccount); $('cloud-save').addEventListener('click',()=>saveCloudProject(false));
  window.addEventListener('storage',event=>{if(!event||event.key===ACCOUNT_KEY||event.key===null)verifyAccount();});
  window.addEventListener('rj:session-change',verifyAccount);
  window.addEventListener('beforeunload',syncEditor); load(); cloudControls(); verifyAccount();
})();
