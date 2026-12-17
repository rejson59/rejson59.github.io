/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.join(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'rejhub2/rejcode.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'rejhub2/rejcode-app/rejcode.js'), 'utf8');
const checks = [
  ['strona ma metadane platformy i nie pomija licencji', () => {
    assert.match(html, /<title>RejCode/);
    assert.match(html, /name="description"/);
    assert.match(html, /href="\/hub\/prime.css/);
    for (const file of ['rejhub2/rejcode-app/rejcode.css','rejhub2/rejcode-app/rejcode.js','rejhub2/rejcode-vendor/codemirror.js','rejhub2/rejcode-vendor/fflate.js','rejhub2/rejcode-vendor/CODEMIRROR-LICENSE.txt','rejhub2/rejcode-vendor/FFLATE-LICENSE.txt']) assert.ok(fs.existsSync(path.join(root,file)), 'brak zasobu '+file);
    assert.match(html, /class="license-line"/);
    assert.match(html, /id="cloud-login"/);
    assert.match(html, /id="cloud-projects"/);
    assert.match(html, /href="\/licencja"/);
    assert.match(html, /sandbox="allow-scripts"/);
  }],
  ['edytor działa na danych lokalnych i ma podgląd', async () => {
    const dom = new JSDOM(html, { url:'https://rejhub.vercel.app/rejcode', runScripts:'outside-only', pretendToBeVisual:true });
    const w = dom.window;
    w.CodeMirror = { fromTextArea(element, options) {
      let value=''; const handlers={};
      const editor={ on(name,fn){handlers[name]=fn;}, getValue(){return value;}, setValue(next){value=next;handlers.change?.();}, clearHistory(){}, refresh(){}, setOption(){}, getCursor(){return {line:0,ch:0};}, getSearchCursor(){return {findNext:()=>false};}, focus(){}, setSelection(){}, toTextArea(){} }; w.__rejEditor=editor; return editor;
    }};
    w.fflate = { zipSync(){return new Uint8Array([80,75]);}, strToU8:s=>new TextEncoder().encode(s), strFromU8:b=>new TextDecoder().decode(b), unzipSync(){return {};}};
    w.eval(script);
    await new Promise(resolve=>w.setTimeout(resolve,0));
    assert.equal(w.document.querySelectorAll('#file-tree button').length,3);
    assert.equal(w.document.querySelectorAll('#tabs [role="tab"]').length,1);
    assert.equal(w.localStorage.getItem('rejcode.project.v1'),null,'otwarcie pliku nie jest oznaczane jako edycja');
    w.document.getElementById('run-code').click();
    const rendered=w.document.getElementById('preview').srcdoc;
    assert.match(rendered,/REJCODE STARTER/);
    assert.match(rendered,/<style>[\s\S]*background: #111827/);
    assert.match(rendered,/document\.querySelector/);
    assert.match(w.document.getElementById('output').textContent,/Podgląd uruchomiony/);
    const save=w.localStorage.getItem('rejcode.project.v1');
    assert.ok(save);
    assert.match(save,/index\.html/);
    w.document.querySelector('[data-panel="terminal"]').click();
    assert.equal(w.document.getElementById('terminal-pane').hidden,false);
    assert.equal(w.document.getElementById('preview-pane').hidden,true);
    w.__rejEditor.setValue('<h1>autosave</h1>');
    await new Promise(resolve=>w.setTimeout(resolve,500));
    assert.match(w.localStorage.getItem('rejcode.project.v1'),/autosave/,'zmiany edytora zapisują się automatycznie');
    w.prompt=()=> 'main.html';w.confirm=()=>true;w.document.getElementById('rename-file').click();
    assert.ok(Array.from(w.document.querySelectorAll('#file-tree button')).some(button=>button.textContent.includes('main.html')),'aktywny plik można zmienić nazwą');
    w.document.getElementById('delete-file').click();
    await new Promise(resolve=>w.setTimeout(resolve,500));
    const renamed=JSON.parse(w.localStorage.getItem('rejcode.project.v1')).files;
    assert.ok(!Object.hasOwn(renamed,'main.html'),'usunięcie aktywnego pliku trafia do lokalnego zapisu');
    assert.ok(Object.hasOwn(renamed,'app.js'));
    dom.window.close();
  }],
  ['sesja konta weryfikowana serwerowo, zapis do RejSejf i autosynchronizacja', async () => {
    const dom = new JSDOM(html, { url:'https://rejhub.vercel.app/rejcode', runScripts:'outside-only', pretendToBeVisual:true });
    const w=dom.window, calls=[];let project=null, revision=0;
    w.Element.prototype.scrollIntoView=function(){};
    w.localStorage.setItem('rejson_community_session_v1',JSON.stringify({token:'a-valid-session-token-12345678',username:'wpis-z-local-storage-nie-jest-zaufany'}));
    w.confirm=()=>true;
    w.fetch=async(url,options)=>{
      const fn=String(url).split('/').pop(), body=JSON.parse(options.body);calls.push({fn,body});
      let data;
      if(fn==='community_whoami')data={username:'potwierdzone-konto'};
      else if(fn==='rejsejf_list')data=project?[project]:[];
      else if(fn==='rejcode_project_save'){revision++;project={id:'cloud-project-1',kind:'file',title:'RejCode - Moj-projekt.zip',content:body.p_content,size:100,updated_at:new Date(Date.now()+revision*1000).toISOString()};data={id:project.id,updated_at:project.updated_at};}
      else if(fn==='rejsejf_get')data={id:project.id,kind:'file',title:project.title,content:project.content,updated_at:project.updated_at};
      else throw new Error('nieoczekiwane RPC '+fn);
      return {ok:true,json:async()=>data};
    };
    w.CodeMirror={fromTextArea(){let value='';const handlers={};const editor={on(k,fn){handlers[k]=fn;},getValue(){return value;},setValue(v){value=v;handlers.change?.();},clearHistory(){},refresh(){},setOption(){},getCursor(){return {line:0,ch:0};},getSearchCursor(){return {findNext:()=>false};},focus(){},setSelection(){},toTextArea(){}};w.__rejEditor=editor;return editor;}};
    w.eval(fs.readFileSync(path.join(root,'rejhub2/rejcode-vendor/fflate.js'),'utf8'));
    w.eval(script);
    const waitFor=async(test)=>{for(let i=0;i<40;i++){if(test())return;await new Promise(resolve=>w.setTimeout(resolve,50));}assert.ok(test(),'warunek nie został spełniony w terminie: '+w.document.getElementById('cloud-status').textContent);};
    await waitFor(()=>!w.document.getElementById('cloud-save').disabled);
    assert.match(w.document.getElementById('cloud-status').textContent,/potwierdzone-konto/);
    assert.doesNotMatch(w.document.getElementById('cloud-status').textContent,/wpis-z-local-storage/);
    w.document.getElementById('cloud-save').click();
    await waitFor(()=>revision===1&&/Zsynchronizowano/.test(w.document.getElementById('cloud-status').textContent));
    assert.equal(calls.find(x=>x.fn==='rejcode_project_save').body.p_id,null,'pierwszy zapis tworzy nowy projekt');
    w.__rejEditor.setValue('<h1>remote-autosave</h1>');
    await waitFor(()=>revision===2);
    const update=calls.filter(x=>x.fn==='rejcode_project_save')[1];
    assert.equal(update.body.p_id,'cloud-project-1','kolejny zapis aktualizuje archiwum projektu');
    assert.ok(update.body.p_updated,'aktualizacja jest chroniona wersją serwerową');
    assert.ok(update.body.p_content.length>0,'projekt został spakowany do archiwum ZIP');
    assert.match(w.localStorage.getItem('rejcode.project.v1'),/remote-autosave/,'lokalna kopia nadal działa');
    w.__rejEditor.setValue('<h1>inna lokalna wersja</h1>');
    w.document.querySelector('#cloud-projects .rc-cloud-item button').click();
    await waitFor(()=>/Otworzono/.test(w.document.getElementById('cloud-status').textContent));
    assert.match(w.__rejEditor.getValue(),/remote-autosave/,'archiwum konta przenosi projekt i jego pliki na kolejne urządzenie');
    dom.window.close();
  }]
];
(async()=>{
  for (const [name,fn] of checks) { await fn(); console.log('✔ '+name); }
  console.log('✔ rejcode.test.js — '+checks.length+' testy');
})().catch(e=>{console.error(e);process.exitCode=1;});
