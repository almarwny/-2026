/* v160: طبقة حماية مركزية — مسارات في القاعدة يكتبها المجهول، فكل ما يُقرأ منها غير موثوق.
   تُحمَّل قبل أي سكربت آخر. تنظّف ردود firebasedatabase قبل وصولها إلى العرض. */
/* v161: false = المرحلة 1 (الحسابات + كلمات المرور القديمة) · true = المرحلة 2 (الحسابات فقط) */
window.ACCOUNTS_ONLY=true;
window.staffSession=function(){try{return JSON.parse(localStorage.getItem('staffSession')||'null')}catch(e){return null}};
window.staffSignOut=function(){try{if(localStorage.getItem('staffSession')){localStorage.removeItem('staffSession');localStorage.removeItem('mSysAuth')}}catch(e){}};
/* المرحلة 2: لا دخول لصفحات العمل دون حساب */
(function(){
  try{
    if(window.ACCOUNTS_ONLY&&/\/(office|branch|prices)(\.html)?$/.test(location.pathname)&&!window.staffSession()){
      ['ops.office.auth','ops.office.at','yipo_branch_auth','yipo_branch_at'].forEach(function(k){localStorage.removeItem(k)});
      location.replace('./');
    }
  }catch(e){}
})();
(function(){
  var NUM={price:1,ws:1,ret:1,ws_cur:1,ret_cur:1,ws_prv:1,ret_prv:1,ord:1,seenT:1,ts:1};
  var ID={id:1,cid:1,pid:1,commodityId:1};
  var NUMRE=/^[\s\d.,\-+٠-٩٫٬]*$/;
  function text(s){return s.replace(/</g,'‹').replace(/>/g,'›')}
  function allNumeric(o){return Object.keys(o).every(function(k){return /^\d+$/.test(k)})}
  function clean(v,key,lists){
    if(typeof v==='string'){
      v=text(v);
      if(ID[key])v=v.replace(/["'`\\]/g,'');
      if(NUM[key]&&!NUMRE.test(v))v='';
      return v;
    }
    if(!v||typeof v!=='object')return v;
    /* قوائم الدفعات والأصناف: يجب أن تكون قوائم فعلاً */
    if(lists&&(key==='items'||key==='batches')){
      if(!Array.isArray(v)){
        if(allNumeric(v))v=Object.keys(v).map(function(k){return v[k]});
        else if(key==='items')v=[];
      }
      if(Array.isArray(v))v=v.filter(function(x){return x!==null&&x!==undefined});
    }
    if(Array.isArray(v))return v.map(function(x){return clean(x,'',lists)});
    var o={};
    Object.keys(v).forEach(function(k){
      if(k==='length'||k==='__proto__')return;
      o[text(k)]=clean(v[k],k,lists);
    });
    return o;
  }
  /* lists=true لمسار نظام التجار فقط (في تقرير المكتب items خريطة وليست قائمة) */
  window.dbSafe=function(data,url){return clean(data,'',/\/merchant-system\//.test(String(url||'')))};
  var f=window.fetch.bind(window);
  window.fetch=function(input,init){
    var u=(typeof input==='string')?input:(input&&input.url)||'';
    return f(input,init).then(function(res){
      if(u.indexOf('firebasedatabase.app')>-1){
        var json=res.json.bind(res);
        res.json=function(){return json().then(function(d){return window.dbSafe(d,u.split('?')[0])})};
      }
      return res;
    });
  };
})();

/* v163: تغيير كلمة مرور الحساب الحالي (بلا بريد استعادة) — يتحقق من الكلمة الحالية ثم يحدّث عبر Firebase Auth */
(function(){
  var AK='AIzaSyD8m6k6QVDI750UyvyJnJaciN2Uw6elaAY';
  function post(ep,body){return fetch('https://identitytoolkit.googleapis.com/v1/accounts:'+ep+'?key='+AK,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})}
  function el(t,a,k){var e=document.createElement(t);for(var x in a)e.setAttribute(x,a[x]);(k||[]).forEach(function(c){e.appendChild(typeof c==='string'?document.createTextNode(c):c)});return e}
  window.changeMyPassword=function(){
    var s=window.staffSession();
    if(!s){alert('هذه الميزة لحسابات البريد. ادخل من البوابة ← دخول بحساب.');return}
    if(document.getElementById('cpwBox'))return;
    var st='width:100%;box-sizing:border-box;padding:10px;margin:6px 0;font-size:15px;border:1px solid #bbb;border-radius:8px;direction:ltr;text-align:left';
    var em=el('input',{type:'email',placeholder:'بريد الحساب',autocomplete:'username',style:st});em.value=s.email||'';
    var o=el('input',{type:'password',placeholder:'كلمة المرور الحالية',autocomplete:'current-password',style:st});
    var n=el('input',{type:'password',placeholder:'كلمة المرور الجديدة (10 أحرف فأكثر)',autocomplete:'new-password',style:st});
    var n2=el('input',{type:'password',placeholder:'أعد كتابة الجديدة',autocomplete:'new-password',style:st});
    var msg=el('div',{style:'min-height:20px;font-size:13px;color:#b00020;margin:4px 0'});
    var go=el('button',{type:'button',style:'padding:10px 18px;border:0;border-radius:8px;background:#0d5ea6;color:#fff;font-size:15px;cursor:pointer'},['حفظ']);
    var no=el('button',{type:'button',style:'padding:10px 18px;border:1px solid #bbb;border-radius:8px;background:#fff;font-size:15px;cursor:pointer;margin-inline-start:8px'},['إلغاء']);
    var box=el('div',{id:'cpwBox',dir:'rtl',style:'background:#fff;color:#111;padding:20px;border-radius:12px;width:min(92vw,380px);font-family:inherit'},[el('h3',{style:'margin:0 0 8px'},['تغيير كلمة مروري']),em,o,n,n2,msg,go,no]);
    var wrap=el('div',{style:'position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:99999'},[box]);
    document.body.appendChild(wrap);
    no.onclick=function(){wrap.remove()};
    go.onclick=function(){
      var email=em.value.trim();
      if(!email||!o.value){msg.textContent='اكتب البريد وكلمتك الحالية';return}
      if(n.value.length<10){msg.textContent='الجديدة قصيرة: 10 أحرف على الأقل';return}
      if(n.value!==n2.value){msg.textContent='الكلمتان غير متطابقتين';return}
      if(n.value===o.value){msg.textContent='الجديدة مطابقة للحالية';return}
      go.disabled=true;msg.style.color='#555';msg.textContent='جارٍ الحفظ…';
      post('signInWithPassword',{email:email,password:o.value,returnSecureToken:true}).then(function(a){
        if(!a.ok)throw 'الكلمة الحالية أو البريد غير صحيح';
        if(a.j.localId!==s.uid)throw 'هذا ليس الحساب المسجل دخوله حالياً';
        return post('update',{idToken:a.j.idToken,password:n.value,returnSecureToken:true});
      }).then(function(b){
        if(!b.ok)throw (b.j&&b.j.error&&/WEAK_PASSWORD/.test(b.j.error.message))?'كلمة ضعيفة، اختر أطول':'تعذر الحفظ — حاول لاحقاً';
        try{localStorage.setItem('mSysAuth',JSON.stringify({t:b.j.idToken,r:b.j.refreshToken,e:Date.now()+(parseInt(b.j.expiresIn,10)-120)*1000}));s.email=email;localStorage.setItem('staffSession',JSON.stringify(s))}catch(e){}
        msg.style.color='#0a7a2f';msg.textContent='تم تغيير كلمة المرور ✓';setTimeout(function(){wrap.remove()},1800);
      }).catch(function(e){msg.style.color='#b00020';msg.textContent=typeof e==='string'?e:'تعذر الاتصال — تأكد من الإنترنت';go.disabled=false});
    };
  };
})();

/* v164: حسابات التجار والمشرفين — الهاتف يتحول إلى بريد داخلي ثابت (لا يُرسل إليه شيء).
   يجب أن تطابق هذه الدالة تماماً دالة سكربت create-merchant-accounts.js */
window.MERCHANTS_ACCOUNTS_ONLY=true; /* المرحلة 2 للتجار: true = لا دخول إلا بالحساب */
window.mAcctEmail=function(phone){
  var s=String(phone==null?'':phone).toLowerCase().replace(/[\u0660-\u0669]/g,function(c){return c.charCodeAt(0)-0x660}).replace(/[\u06f0-\u06f9]/g,function(c){return c.charCodeAt(0)-0x6f0});
  s=s.replace(/[^0-9a-z]/g,'');
  return s?s+'@m.hajjah.com':'';
};
