const C = require('@sparticuz/chromium').default;
const puppeteer = require('puppeteer-core');
const http = require('http'), fs = require('fs'), path = require('path');

const ROOT = '/home/user/-2026/site-main';
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const PRIME = "<scr"+"ipt>try{localStorage.setItem('staffSession',JSON.stringify({email:'qa-harness@local',name:'QA Harness',role:'branch',branch:'__master__'}));localStorage.setItem('yipo_branch_auth','__master__');localStorage.setItem('yipo_branch_at',String(Date.now()));}catch(e){window.__primeErr=String(e)}</scr"+"ipt>";

const server = http.createServer((req,res)=>{
  let p = decodeURIComponent(req.url.split('?')[0]);
  if(p==='/') p='/index.html';
  const f = path.join(ROOT,p);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf');}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
});

const VPS = [{w:320,h:568},{w:390,h:844},{w:768,h:1024},{w:1280,h:800}];
const out = {engine:null, harness:'branch.html served with 1-line auth-prime script injected at runtime (no on-disk change)', viewports:[], functional:{}, pageErrors:[]};

const SEED = `
  DB.retail=[{id:'t-r1',cid:'c1',date:'2027-01-01',gov:'حجة',type:'معلبات',brand:'تجزئة-أ',unit:'كجم',weight:1,price:100,merchant:'تاجر',phone:'',notes:'—',_kind:'تجزئة'},
                    {id:'t-r2',cid:'c2',date:'2027-01-01',gov:'حجة',type:'معلبات',brand:'تجزئة-ب',unit:'كجم',weight:1,price:200,merchant:'تاجر',phone:'',notes:'—',_kind:'تجزئة'}];
  DB.wholesale=[{id:'t-w1',cid:'c3',date:'2027-01-01',gov:'حجة',type:'معلبات',brand:'جملة-س',unit:'كجم',weight:1,price:300,merchant:'تاجر',phone:'',notes:'—',_kind:'جملة'},
                       {id:'t-w2',cid:'c4',date:'2027-01-01',gov:'حجة',type:'معلبات',brand:'جملة-ص',unit:'كجم',weight:1,price:400,merchant:'تاجر',phone:'',notes:'—',_kind:'جملة'}];
  window.__brands=()=>[...document.querySelectorAll('#editListTable tbody tr')].map(t=>t.children[5].textContent.trim());
  window.confirm=()=>true; 'ok'`;

async function openPage(browser, w, h){
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', async req => {
    const u = req.url();
    if (u.includes('/branch.html')) {
      let body = fs.readFileSync(path.join(ROOT,'branch.html'),'utf8');
      body = body.replace('<body>', '<body>'+PRIME);   // قبل safe.js ليُقبل كجلسة
      return req.respond({status:200, contentType:'text/html; charset=utf-8', body});
    }
    return req.continue();
  });
  page.on('pageerror', e => out.pageErrors.push(String(e).split('\n')[0].slice(0,130)));
  await page.setViewport({width:w, height:h, deviceScaleFactor:1, isMobile:w<=768, hasTouch:w<=768});
  return page;
}
const BASE = () => 'http://127.0.0.1:' + server.address().port + '/branch.html';

(async () => {
  await new Promise(r => server.listen(0,'127.0.0.1',r));
  const browser = await puppeteer.launch({args:[...C.args,'--no-sandbox','--disable-dev-shm-usage'],
    executablePath:'/tmp/chromium', headless:true});
  out.engine = await browser.version();

  for (const vp of VPS){
    const page = await openPage(browser, vp.w, vp.h);
    await page.goto(BASE(), {waitUntil:'domcontentloaded'});
    await new Promise(r=>setTimeout(r,1100));
    const guard = await page.evaluate('({url:location.pathname, bar:!!document.getElementById("editEntryBar")})');
    if(!guard.bar){ out.viewports.push({vp:vp.w, error:'bar missing', url:guard.url}); await page.close(); continue; }
    await page.evaluate(SEED);
    const m = await page.evaluate(() => {
      const bar = document.getElementById('editEntryBar');
      const btns = [...bar.querySelectorAll('button')];
      const info = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
        return {x:+r.x.toFixed(1), y:+r.y.toFixed(1), w:+r.width.toFixed(1), h:+r.height.toFixed(1),
                display:cs.display, visibility:cs.visibility, opacity:cs.opacity, fontSize:cs.fontSize, bg:cs.backgroundColor}; };
      const hit = el => { const r = el.getBoundingClientRect();
        const t = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2);
        return !!(t && (t===el || el.contains(t))); };
      const bs = btns.map(b => ({...info(b), text:b.textContent.trim(), hitTest:hit(b), inViewport:(b.getBoundingClientRect().left>=-0.5 && b.getBoundingClientRect().right<=window.innerWidth+0.5)}));
      const a = btns[0].getBoundingClientRect(), b2 = btns[1].getBoundingClientRect();
      return { bar: info(bar), buttons: bs,
        overlap: !(a.right<=b2.left || b2.right<=a.left || a.bottom<=b2.top || b2.bottom<=a.top),
        sameRow: Math.abs(a.top-b2.top) < 2,
        docScrollW: document.documentElement.scrollWidth, innerW: window.innerWidth,
        hOverflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
    });
    await page.screenshot({path:`/tmp/vp-${vp.w}.png`, clip:{x:0,y:0,width:vp.w,height:Math.min(vp.h,760)}});
    out.viewports.push({vp:vp.w, ...m});
    await page.close();
  }

  // ===== وظائف في متصفح حقيقي =====
  const page = await openPage(browser, 390, 844);
  await page.goto(BASE(), {waitUntil:'domcontentloaded'}); await new Promise(r=>setTimeout(r,1100));
  await page.evaluate(SEED);
  const f = {};
  await page.click('#editEntryBar button:nth-child(1)'); await new Promise(r=>setTimeout(r,200));
  f.retail = await page.evaluate('({shown:document.getElementById("modalBg").classList.contains("show"),title:document.getElementById("modalTitle").textContent,brands:__brands()})');
  await page.screenshot({path:'/tmp/vp-modal-retail.png', clip:{x:0,y:0,width:390,height:700}});
  await page.evaluate('closeModal()'); f.closed = await page.evaluate('!document.getElementById("modalBg").classList.contains("show")');
  await page.click('#editEntryBar button:nth-child(2)'); await new Promise(r=>setTimeout(r,200));
  f.wholesale = await page.evaluate('({shown:document.getElementById("modalBg").classList.contains("show"),title:document.getElementById("modalTitle").textContent,brands:__brands()})');
  f.before = await page.evaluate('JSON.stringify({r:DB.retail.length,w:DB.wholesale.length})');
  await page.evaluate('deleteRecord("wholesale","t-w1")'); await new Promise(r=>setTimeout(r,200));
  f.isolation = await page.evaluate('({after:JSON.stringify({r:DB.retail.length,w:DB.wholesale.length}),brands:__brands()})');
  await page.evaluate('DB.retail=[]; openEditList("retail")'); await new Promise(r=>setTimeout(r,200));
  f.empty = await page.evaluate('({shown:document.getElementById("modalBg").classList.contains("show"),body:document.getElementById("modalBody").textContent.trim().slice(0,60)})');
  await page.screenshot({path:'/tmp/vp-modal-empty.png', clip:{x:0,y:0,width:390,height:420}});
  out.functional = f;

  await browser.close(); server.close();
  fs.writeFileSync('/tmp/visual-results.json', JSON.stringify(out,null,2));
  console.log(JSON.stringify(out,null,2));
})().catch(e=>{ console.error('FAIL', e.message.split('\n')[0]); process.exit(1); });

/* ============================================================
   تشغيل هذا الملف في بيئة أخرى:
   1) npm i puppeteer-core @sparticuz/chromium
   2) يلزم متصفح Chromium (هنا: /tmp/chromium مع بدائل NSS)
   3) LD_LIBRARY_PATH=/path/to/nssstub node qa/visual-harness.js
   ملاحظات:
   - الاستجابة المعدّلة لـbranch.html تحقن جلسة اختبار اصطناعية (staffSession + yipo_branch_*)
     لأن safe.js يمنع فتح الصفحة دون جلسة موظف. الملف على القرص لا يُعدَّل.
   - لا يعدّل أي بيانات حقيقية: البذر داخل الذاكرة فقط (DB.retail / DB.wholesale).
   - لا يكتب إلى Firebase: لا يوجد اتصال بالشبكة في الاختبار.
   ============================================================ */
