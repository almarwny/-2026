/* P1 — اختبارات DOM (jsdom). التشغيل:
     npm i jsdom
     TARGET=../site-main/branch.html node jsdom-p1.test.js
   ملاحظة: jsdom ينفّذ JavaScript/DOM فقط — لا تخطيط ولا CSS ولا media queries. */
function loadJsdom(){
  const tries = ['jsdom', process.cwd()+'/node_modules/jsdom', __dirname+'/node_modules/jsdom'];
  for (const p of tries){ try { return require(p); } catch(e){} }
  console.error('jsdom غير مثبّت — نفّذ: npm i jsdom');
  process.exit(3);
}
const {JSDOM, VirtualConsole} = loadJsdom();
const FILE = process.env.TARGET || '/home/user/-2026/site-main/branch.html';
const results = [];
const ok  = (id,msg) => results.push(['PASS',id,msg]);
const bad = (id,msg) => results.push(['FAIL',id,msg]);

const vc = new VirtualConsole();
let pageErrs=[];
vc.on('jsdomError', e => pageErrs.push(e.message.split('\n')[0].slice(0,120)));

(async () => {
  const dom = await JSDOM.fromFile(FILE, {
    runScripts:'dangerously', resources:'usable', pretendToBeVisual:true, virtualConsole:vc,
    beforeParse(w){
      w.fetch = () => Promise.reject(new Error('offline-test'));
      w.WebSocket = function(){ this.close=()=>{}; this.send=()=>{}; this.addEventListener=()=>{}; };
      Object.defineProperty(w.navigator,'onLine',{value:false,configurable:true});
      w.print=()=>{}; w.confirm=()=>true; w.alert=()=>{};
    }
  });
  await new Promise(r => dom.window.addEventListener('load', r));
  await new Promise(r => setTimeout(r, 600));
  const w = dom.window, E = s => w.eval(s);

  // ---------- T0: الأزرار موجودة ومرتبطة ----------
  const btns = E(`JSON.stringify(Array.from(document.querySelectorAll('#editEntryBar button')).map(b=>({t:b.textContent.trim(),o:b.getAttribute('onclick')})))`);
  const list = JSON.parse(btns);
  (list.length===2 && list[0].o==="openEditList('retail')" && list[1].o==="openEditList('wholesale')")
    ? ok('T0','زرّان بمعالجين صحيحين: '+btns) : bad('T0','غير متوقع: '+btns);

  // ---------- بذر البيانات ----------
  const SEED = `
    window.__rec = (id,brand,price,kind)=>({id,cid:'c-'+id,date:'2027-01-01',gov:'حجة',type:'معلبات',
      brand,unit:'كجم',weight:1,price,merchant:'تاجر '+kind,phone:'',notes:'ملاحظة '+id,_kind:kind});
    DB.retail    = [__rec('r1','RETAIL-A',100,'تجزئة'), __rec('r2','RETAIL-B',200,'تجزئة')];
    DB.wholesale = [__rec('w1','WHOLESALE-X',300,'جملة'), __rec('w2','WHOLESALE-Y',400,'جملة')];
    'seeded'`;
  E(SEED);

  const snap = () => E(`JSON.stringify({r:DB.retail.map(x=>x.id+':'+x.price),w:DB.wholesale.map(x=>x.id+':'+x.price)})`);
  const rows = () => JSON.parse(E(`JSON.stringify(Array.from(document.querySelectorAll('#editListTable tbody tr')).map(tr=>tr.children[5].textContent.trim()))`));
  const title = () => E(`document.getElementById('modalTitle').textContent`);
  const shown = () => E(`document.getElementById('modalBg').classList.contains('show')`);
  const bodyTxt = () => E(`document.getElementById('modalBody').textContent.trim()`);

  // ---------- T1: سجل التجزئة ----------
  E(`document.querySelectorAll('#editEntryBar button')[0].click()`);
  let r1 = rows();
  (shown()===true && r1.length===2 && r1[0]==='RETAIL-A' && r1[1]==='RETAIL-B')
    ? ok('T1','التجزئة: معروضة فقط — '+JSON.stringify(r1)+' | العنوان: '+title())
    : bad('T1','rows='+JSON.stringify(r1)+' shown='+shown());

  // ---------- T4: الإلغاء/الإغلاق والعودة ----------
  E(`closeModal()`); const closed = shown()===false;
  E(`document.querySelectorAll('#editEntryBar button')[1].click()`);
  (closed && shown()===true && title().includes('الجملة'))
    ? ok('T4','الإغلاق ثم إعادة الفتح تعمل؛ العنوان الآن: '+title())
    : bad('T4','closed='+closed+' shown='+shown()+' title='+title());

  // ---------- T2: سجل الجملة ----------
  let r2 = rows();
  (r2.length===2 && r2[0]==='WHOLESALE-X' && r2[1]==='WHOLESALE-Y')
    ? ok('T2','الجملة: معروضة فقط — '+JSON.stringify(r2))
    : bad('T2','rows='+JSON.stringify(r2));

  // ---------- T5a: تعديل التجزئة لا يمسّ الجملة ----------
  const before = snap();
  E(`document.querySelectorAll('#editEntryBar button')[0].click()`);
  E(`startEditRecord('retail','r2')`);
  const hasInputs = E(`!!(document.getElementById('inpPrice_r2') && document.getElementById('inpMerch_r2') && document.getElementById('inpNotes_r2'))`);
  E(`document.getElementById('inpPrice_r2').value='250';
     document.getElementById('inpMerch_r2').value='تاجر معدل';
     saveEditedRecord('retail','r2')`);
  const afterEdit = JSON.parse(snap());
  (hasInputs && afterEdit.r.join()==='r1:100,r2:250' && afterEdit.w.join()===JSON.parse(before).w.join())
    ? ok('T5a','تعديل التجزئة (r2=250) لم يمسّ الجملة: '+JSON.stringify(afterEdit))
    : bad('T5a','before='+before+' after='+JSON.stringify(afterEdit)+' inputs='+hasInputs);

  // ---------- T5b: حذف سجل تجزئة لا يمسّ الجملة ----------
  const b2 = JSON.parse(snap());
  E(`deleteRecord('retail','r1')`);
  const afterDel = JSON.parse(snap());
  (afterDel.r.join()==='r2:250' && afterDel.w.join()===b2.w.join())
    ? ok('T5b','حذف r1 من التجزئة فقط: '+JSON.stringify(afterDel)+' | صفوف الآن: '+JSON.stringify(rows()))
    : bad('T5b','after='+JSON.stringify(afterDel));

  // ---------- T5c: حذف جماعي للتجزئة لا يمسّ الجملة ----------
  const b3 = JSON.parse(snap());
  E(`toggleEditCheckAll(true); bulkDeleteRecords()`);
  const afterBulk = JSON.parse(snap());
  (afterBulk.r.length===0 && afterBulk.w.join()===b3.w.join())
    ? ok('T5c','الحذف الجماعي أفرغ التجزئة فقط: '+JSON.stringify(afterBulk))
    : bad('T5c','after='+JSON.stringify(afterBulk));

  // ---------- T3: القائمة الفارغة ----------
  E(`openEditList('retail')`);
  const t3 = bodyTxt();
  (t3.includes('لا توجد سجلات') && !t3.includes('WHOLESALE'))
    ? ok('T3','قائمة فارغة: «'+t3.slice(0,40)+'» بلا تسرّب سجلات الجملة')
    : bad('T3','body='+t3.slice(0,80));
  // والجملة ما زالت سليمة
  E(`openEditList('wholesale')`);
  const r3 = rows();
  (r3.length===2)
    ? ok('T3b','سجل الجملة سليم بعد الحذف الجماعي للتجزئة: '+JSON.stringify(r3))
    : bad('T3b','rows='+JSON.stringify(r3));

  // ---------- التقرير ----------
  console.log('\n===== نتائج P1 (jsdom — تنفيذ DOM وليس متصفحًا) =====');
  let fails=0;
  for(const [st,id,msg] of results){ if(st==='FAIL') fails++; console.log(`[${st}] ${id} — ${msg}`); }
  console.log(`\nالإجمالي: ${results.length-fails} ناجح / ${fails} فاشل`);
  console.log('أخطاء الصفحة (jsdom):', pageErrs.length ? pageErrs.slice(0,4) : 'لا شيء مؤثر');
  dom.window.close();
  process.exit(fails?1:0);
})().catch(e=>{ console.error('HARNESS FAIL:', e.message.split('\n')[0]); process.exit(2); });
