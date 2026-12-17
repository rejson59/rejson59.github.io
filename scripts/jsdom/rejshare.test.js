/* © 2026 rejson59 — all rights reserved. RejShare checks. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'../..');
const html=fs.readFileSync(path.join(root,'rejhub2/rejshare.html'),'utf8');
const js=fs.readFileSync(path.join(root,'rejhub2/rejshare/rejshare.js'),'utf8');
const css=fs.readFileSync(path.join(root,'rejhub2/rejshare/rejshare.css'),'utf8');
const sql=fs.readFileSync(path.join(root,'supabase/2026-12-16_rejshare_pairing.sql'),'utf8');

async function responseFor(handler,request){const headers={};const res={statusCode:200,setHeader(name,value){headers[name]=value;},end(body){this.body=body;}};await handler(request,res);return {status:res.statusCode,headers,body:JSON.parse(res.body||'null')};}

(async()=>{
  assert.match(html,/<title>RejShare/);assert.match(html,/id="join-code"/);assert.match(html,/id="create-pair"/);assert.match(html,/id="confirm-match"/);assert.match(html,/id="file-to-send"/);assert.match(html,/name="description"/);assert.match(html,/class="license-line"/);assert.match(html,/kod 4-cyfrowy nie jest hasłem/i);
  assert.match(css,/grid-template-columns:1fr 54px 1fr/);assert.match(css,/max-width:680px/);
  const dom=new JSDOM(html,{url:'https://rejhub.vercel.app/rejshare',runScripts:'outside-only'});dom.window.eval(js);assert.equal(dom.window.document.getElementById('create-pair').disabled,true,'bez obsługi WebRTC UI nie pozwala rozpocząć parowania');assert.match(dom.window.document.getElementById('pair-status').textContent,/nie obsługuje WebRTC/i);dom.window.close();const scanned=new JSDOM(html,{url:'https://rejhub.vercel.app/rejshare#kod=0427',runScripts:'outside-only'});scanned.window.eval(js);assert.equal(scanned.window.document.getElementById('join-code').value,'0427','QR uzupełnia kod w formularzu');assert.equal(scanned.window.location.hash,'','kod zeskanowany z QR znika z historii adresu');scanned.window.close();
  assert.match(sql,/create table if not exists public\.rejshare_rooms/i);assert.match(sql,/expires_at timestamptz not null default \(clock_timestamp\(\) \+ interval '2 minutes'\)/i);assert.match(sql,/alter table public\.rejshare_rooms enable row level security/i);assert.match(sql,/revoke all on public\.rejshare_rooms from public, anon, authenticated/i);assert.match(sql,/grant execute on function public\.rejshare_create\(text,text,text\) to service_role/i);assert.match(sql,/cron\.schedule\('rejshare-cleanup', '\* \* \* \* \*'/i);assert.match(sql,/for update/i);assert.match(sql,/octet_length\(p_offer\) > 65536/i);
  for(const fn of ['rejshare_rate_limit','rejshare_create','rejshare_request','rejshare_host_status','rejshare_guest_status','rejshare_decide','rejshare_answer','rejshare_close','rejshare_cancel','rejshare_cleanup_expired']){const start=sql.indexOf('create or replace function public.'+fn);const part=sql.slice(start,sql.indexOf('$$;',start)+3);assert.match(part,/security definer set search_path = pg_catalog, public/i,fn+' is restricted');}
  const {default:handler}=await import(path.join(root,'rejhub2/api/rejshare.js'));
  const env={SUPABASE_URL:process.env.SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY:process.env.SUPABASE_SERVICE_ROLE_KEY,REJHUB_SESSION_SECRET:process.env.REJHUB_SESSION_SECRET};process.env.SUPABASE_URL='https://db.example.test';process.env.SUPABASE_SERVICE_ROLE_KEY='service-test-key';process.env.REJHUB_SESSION_SECRET='test-hmac-secret';
  const originalFetch=global.fetch;let calls=[];global.fetch=async(url,options)=>{calls.push({url,options});const body=JSON.parse(options.body);if(url.endsWith('/rejshare_rate_limit'))return {ok:true,json:async()=>({allowed:true,retry_after:20})};if(url.endsWith('/rejshare_create'))return {ok:true,json:async()=>({ok:true,expires_in:120})};return {ok:false,json:async()=>({message:'unexpected'})};};
  try{
    const badMethod=await responseFor(handler,{method:'GET',headers:{}});assert.equal(badMethod.status,405);
    const badOrigin=await responseFor(handler,{method:'POST',headers:{host:'rejhub.vercel.app',origin:'https://evil.example'},body:{action:'create'}});assert.equal(badOrigin.status,403);
    const invalid=await responseFor(handler,{method:'POST',headers:{host:'rejhub.vercel.app',origin:'https://rejhub.vercel.app','x-real-ip':'192.0.2.1'},body:{action:'create',p_code:'12x4'}});assert.equal(invalid.status,400);assert.equal(calls.length,0,'błędne dane nie trafiają do backendu');
    const good=await responseFor(handler,{method:'POST',headers:{host:'rejhub.vercel.app',origin:'https://rejhub.vercel.app','x-real-ip':'192.0.2.2'},body:{action:'create',p_code:'0123',p_host_secret_hash:'a'.repeat(64),p_offer:'v=0'}});assert.equal(good.status,200);assert.deepEqual(good.body,{ok:true,expires_in:120});assert.equal(calls.length,2);assert.match(calls[0].url,/rejshare_rate_limit$/);assert.match(calls[1].url,/rejshare_create$/);assert.equal(calls[1].options.headers.Authorization,'Bearer service-test-key');assert.equal(JSON.stringify(good).includes('service-test-key'),false);
    global.fetch=async()=>({ok:true,json:async()=>({allowed:false,retry_after:44})});const limited=await responseFor(handler,{method:'POST',headers:{host:'rejhub.vercel.app',origin:'https://rejhub.vercel.app','x-real-ip':'192.0.2.3'},body:{action:'create',p_code:'0123',p_host_secret_hash:'b'.repeat(64),p_offer:'v=0'}});assert.equal(limited.status,429);assert.equal(limited.headers['Retry-After'],'44');
  }finally{global.fetch=originalFetch;for(const [key,value] of Object.entries(env)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
  console.log('✔ rejshare.test.js — page, WebRTC gate, API origin/rate limits, SQL grants and expiry');
})().catch(error=>{console.error(error);process.exitCode=1;});
