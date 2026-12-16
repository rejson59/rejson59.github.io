/* Coverage, rendering and privacy checks; no real network or submitted reports. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM, VirtualConsole } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const widget = read('rejson-widgets/widget.js');
const media = read('js/media-capture.js');
const pages = ['rejhub2/index.html','rejhub2/404.html','rejhub2/admin.html','rejhub2/logowanie.html','rejhub2/partnerstwo.html','rejhub2/uslugi.html','rejhub2/profil.html','rejhub2/rejchat.html','rejhub2/rejfile.html','rejson-widgets/index.html','rejhub2/rejtools.html','rejhub2/konto-demo.html'];
const wait = () => new Promise(resolve => setTimeout(resolve, 30));
async function main() {
  /* Pigułka nie jest już wstrzykiwana na każdą stronę — ładują ją tylko
     strony, które jej potrzebują. Sprawdzamy wszystkie takie strony i to,
     że żadna nie ładuje jej dwa razy. */
  for (const page of pages) {
    const count = (read(page).match(/(?:^|[\/"'])(?:rejson-widgets\/)?widget\.js(?:\?|["'])/g) || []).length;
    assert.ok(count <= 1, page + ' widget najwyżej raz');
  }
  for (const page of pages.filter((p) => /widget\.js/.test(read(p)))) {
    const html = read(page);
    const dom = new JSDOM(html, { url: 'https://rejson59.github.io/' + page, runScripts:'outside-only', pretendToBeVisual:true, virtualConsole: new VirtualConsole() });
    const w = dom.window;
    const scripts = [...w.document.querySelectorAll('script[src]')];
    assert.equal(scripts.filter(s => /(?:^|\/)widget\.js(?:\?|$)/.test(s.getAttribute('src'))).length, 1, page + ' widget once');
    assert.equal(scripts.filter(s => /(?:^|\/)media-capture\.js(?:\?|$)/.test(s.getAttribute('src'))).length, 1, page + ' media once');
    const mediaIndex = scripts.findIndex(s => /media-capture\.js/.test(s.getAttribute('src')));
    const widgetIndex = scripts.findIndex(s => /(?:^|\/)widget\.js(?:\?|$)/.test(s.getAttribute('src')));
    assert.ok(mediaIndex < widgetIndex, page + ' media before widget');
    w.fetch = async () => ({ ok:true, json: async () => [] });
    w.matchMedia = () => ({ matches:false, addEventListener(){}, removeEventListener(){} });
    w.eval(media); w.eval(widget);
    w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
    await wait();
    const host = w.document.getElementById('rejson-liquid-widget-root');
    assert.ok(host && host.shadowRoot.querySelector('.rj-closed'), page + ' pill mounted');
    w.RejsonWidget.open();
    assert.ok(host.shadowRoot.querySelector('#rj-min-form'), page + ' form opens');
    assert.ok(w.RJMedia && host.shadowRoot.querySelector('[data-rj-dom]'), page + ' attachment controls');
    w.RejsonWidget.destroy(); dom.window.close();
  }
  console.log(`PASS: pigułka i załączniki na ${pages.length} dokumentach`);

  const dom = new JSDOM('<!doctype html><html><body><div data-rj-private id="private">tajne dane</div><input id="name" value="osobiste"><input id="pin" type="password" value="sekret"><textarea id="message">prywatne</textarea><select id="select"><option>prywatne</option></select><div contenteditable id="edit">prywatne</div><p id="public">public</p></body></html>', {url:'https://rejson59.github.io/rejfile?secret=query#f=secret',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
  const w = dom.window; w.matchMedia = () => ({ matches:false });
  w.URL.createObjectURL = () => 'blob:test'; w.URL.revokeObjectURL = () => {};
  let body;
  w.fetch = async (url,init={}) => {
    if (String(url).includes('submit_feedback')) body=JSON.parse(init.body);
    return {ok:true,json:async()=>String(url).includes('submit_feedback') ? { id:'test' } : []};
  };
  w.eval(media);
  let clone;
  w.html2canvas = async (_el, opts) => {
    clone = w.document.cloneNode(true); opts.onclone(clone);
    return {toBlob: fn => fn(new w.Blob(['image'],{type:'image/jpeg'}))};
  };
  await w.RJMedia.captureDom();
  for (const id of ['private','name','pin','message','select','edit']) {
    assert.equal(clone.getElementById(id).style.getPropertyValue('display'), 'none', `${id} hidden in copy`);
    assert.notEqual(w.document.getElementById(id).style.getPropertyValue('display'), 'none', `${id} original remains untouched`);
  }
  assert.notEqual(clone.getElementById('public').style.display, 'none');
  w.eval(widget); w.document.dispatchEvent(new w.Event('DOMContentLoaded')); await wait();
  w.RejsonWidget.captureError('secret password and sensitive link');
  w.RejsonWidget.open();
  const shadow = w.document.getElementById('rejson-liquid-widget-root').shadowRoot;
  const text = shadow.querySelector('#rj-msg-in'); text.value = 'Przykładowy błąd'; text.dispatchEvent(new w.Event('input',{bubbles:true}));
  shadow.querySelector('#rj-min-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  await wait(); assert.ok(body,'formularz wysłał zgłoszenie do mocka');
  assert.equal(body.p_page_url, 'https://rejson59.github.io/rejfile');
  assert.ok(!JSON.stringify(body.p_diagnostics).includes('secret'));
  assert.ok(JSON.stringify(body.p_diagnostics).includes('Liczba błędów'));
  w.RejsonWidget.destroy(); w.close();
  console.log('PASS: URL bez sekretów; migawka bez pól i oznaczonych obszarów; diagnostyka bez treści błędów');

  const listeners = {};
  let pageHtml = '<html><head></head><body><!-- rejson-widgets/widget.js --></body></html>';
  const mockFetch = async req => typeof req === 'string' ? new Response('{}') : new Response(pageHtml, {status:200,headers:{'content-type':'text/html','content-security-policy':"default-src 'self'"}});
  const context = {self:{location:{origin:'https://rejson59.github.io'},addEventListener:(event,fn)=>listeners[event]=fn,skipWaiting(){},clients:{claim(){}}}, fetch:mockFetch,URL,Response,Headers,Date,Promise,console};
  vm.runInNewContext(read('sw.js'), context);
  async function response() {
    let result; const event={request:{method:'GET',mode:'navigate',destination:'document',url:'https://rejson59.github.io/MyProject/'},waitUntil(){},respondWith(p){result=p;}};
    listeners.fetch(event); assert.ok(result); return result;
  }
  /* Wersję wyspy bierzemy z sw.js — test nie starzeje się przy bumpie ?v=. */
  const islandVersion = (read('sw.js').match(/\/hub\/island\.js\?v=(\d+)/) || [])[1];
  assert.ok(islandVersion, 'sw.js zna wersję wyspy');
  const islandJs = new RegExp('src="/hub/island\\.js\\?v=' + islandVersion + '"', 'g');
  const islandCss = new RegExp('href="/hub/island\\.css\\?v=' + islandVersion + '"', 'g');
  let res = await response(), html = await res.text();
  /* Projekt dostaje wyspę RejHuba, nie wycofaną pigułkę v2.0.0. */
  assert.equal((html.match(/src="\/rejson-widgets\/widget\.js/g)||[]).length,0, 'stara pigułka nie jest już wstrzykiwana');
  assert.equal((html.match(islandJs)||[]).length,1, 'projekt dostaje wyspę');
  assert.equal((html.match(islandCss)||[]).length,1, 'projekt dostaje arkusz wyspy');
  assert.ok(/data-hub-base="https:\/\/rejhub\.vercel\.app"/.test(html), 'odnośniki wyspy prowadzą do RejHuba');
  assert.ok(!/src="\/rejson-widgets\/widget\.js/.test(html), 'bez śladu starej pigułki');
  assert.equal((html.match(/src="\/js\/media-capture\.js\?v=2"/g)||[]).length,1);
  assert.equal((html.match(/mobile-ads\.js/g)||[]).length,0, 'SW nie dodaje reklam do projektów');
  assert.equal(res.headers.get('content-security-policy'),"default-src 'self'");
  pageHtml='<html><head></head><body><script src="/js/media-capture.js?v=1"></script><script src="/rejson-widgets/widget.js?v=8"></script></body></html>';
  res=await response(); html=await res.text();
  assert.equal((html.match(/src="\/rejson-widgets\/widget\.js/g)||[]).length,0, 'stary widget usunięty ze strony');
  assert.equal((html.match(islandJs)||[]).length,1, 'w jego miejsce wchodzi wyspa');
  assert.equal((html.match(/src="\/js\/media-capture\.js\?v=2"/g)||[]).length,1);
  /* Każda wersja starej pigułki znika, a wyspa jest dokładnie jedna. */
  for (const v of ['10','11','13','14']) {
    pageHtml='<html><head></head><body><script src="/rejson-widgets/widget.js?v=' + v + '"></script></body></html>';
    res=await response(); html=await res.text();
    assert.equal((html.match(/rejson-widgets\/widget\.js/g)||[]).length,0,'stara pigułka v'+v+' usunięta');
    assert.equal((html.match(islandJs)||[]).length,1,'jedna wyspa dla v'+v);
  }
  /* Strona, która już ma wyspę, nie dostaje drugiej. */
  pageHtml='<html><head></head><body><script src="/hub/island.js?v=18"></script></body></html>';
  res=await response(); html=await res.text();
  assert.equal((html.match(/src="\/hub\/island\.js/g)||[]).length,1,'bez duplikatu wyspy');
  console.log('PASS: service worker wstrzykuje wyspę zamiast starej pigułki i nie osłabia CSP');
}
main().catch(err => {console.error(err);process.exitCode=1;});
