// The landing page and privacy notice: links to every app, privacy wording, no tracking, CSP-clean, accessible, no sideways scroll.
const test=require('node:test'),assert=require('node:assert/strict');
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'../..');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
let srv,base,browser;
test.before(async()=>{srv=await new Promise(r=>{const s=http.createServer((q,res)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';const f=path.join(ROOT,u);if(!f.startsWith(ROOT)||!fs.existsSync(f)){res.writeHead(404);res.end();return}res.writeHead(200,{'content-type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});s.listen(0,'127.0.0.1',()=>r(s))});base='http://127.0.0.1:'+srv.address().port;browser=await chromium.launch()});
test.after(async()=>{await browser.close();srv.close()});
async function page(o={}){const ctx=await browser.newContext({viewport:o.viewport||{width:390,height:844},bypassCSP:!!o.bypassCSP,locale:'en-GB'});
  await ctx.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSP violation: '+e.violatedDirective)));
  const p=await ctx.newPage(),errors=[],outside=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('request',r=>{if(!r.url().startsWith(base))outside.push(r.url())});return {ctx,p,errors,outside}}

test('landing links every app, the privacy notice, and makes no outside requests',async()=>{const {ctx,p,errors,outside}=await page();
  await p.goto(base+'/');await p.waitForLoadState('networkidle');
  for(const a of ['pulse-fitness','pulse-rest','pulse-money'])assert.ok(await p.locator(`a[href="https://nchain85-boop.github.io/${a}/"]`).count()>=1,a);
  assert.ok(await p.locator('a[href="privacy.html"]').count()>=2,'header and footer privacy links');
  const txt=await p.locator('body').innerText();
  assert.match(txt,/No ads or tracking/);assert.match(txt,/Your logs stay on your phone/);assert.match(txt,/Pulse Fitness/);
  assert.doesNotMatch(txt,/never leaves your phone/i,'old overclaim is gone');
  // Screenshots load and are small.
  for(const n of ['fitness','rest','money']){const sz=fs.statSync(path.join(ROOT,'img',n+'.webp')).size;assert.ok(sz<80000,n+' screenshot under 80 KB')}
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(300);
  assert.ok(await p.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0)),'all images load');
  assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);await ctx.close()});

test('privacy notice names what leaves the phone and how to delete data',async()=>{const {ctx,p,errors}=await page();
  await p.goto(base+'/privacy.html');const t=await p.locator('main').innerText();
  for(const re of [/Open Food Facts/,/Google Calendar/,/GitHub/,/backup/i,/passphrase/i,/[Dd]elete/,/ICO|Information Commissioner/])assert.match(t,re);
  assert.ok(await p.locator('#backups').count()===1,'backup section anchor exists for in-app links');
  assert.deepEqual(errors,[]);await ctx.close()});

test('shows this phone\'s Pulse summary only when an app has been used here',async()=>{const {ctx,p,errors}=await page();
  await p.goto(base+'/');assert.equal((await p.locator('#day').innerText()).trim(),'');
  await p.evaluate(()=>localStorage.setItem('pulse-family.v1',JSON.stringify({v:1,days:{},apps:{'pulse-rest':{line:'7h 40m last night',from:null,days:{},updated:new Date().toISOString()}}})));
  await p.reload();await p.waitForTimeout(200);
  const day=await p.locator('#day').innerText();assert.match(day,/Your day across Pulse/);assert.match(day,/7h 40m last night/);
  assert.equal(await p.locator('#day a[target=_blank]').count(),0,'links open in the same tab on the landing page');
  assert.deepEqual(errors,[]);await ctx.close()});

for(const w of [320,768,1600])test(`no sideways scrolling at ${w}px`,async()=>{const {ctx,p}=await page({viewport:{width:w,height:800}});
  for(const pg of ['/','/privacy.html']){await p.goto(base+pg);await p.waitForTimeout(150);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),pg+' at '+w)}
  await ctx.close()});

test('landing and privacy pass axe (WCAG 2.1 AA)',async()=>{const {ctx,p}=await page({bypassCSP:true});const src=fs.readFileSync(require.resolve('axe-core'),'utf8');
  for(const pg of ['/','/privacy.html']){await p.goto(base+pg);await p.addScriptTag({content:src});
    const r=await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}));
    assert.deepEqual(r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(', ')),[],pg)}
  await ctx.close()});
