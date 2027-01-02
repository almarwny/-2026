# نتائج إزالة تداخل `#v74Fab` مع خط الهيدر (280–768px)

**الحالة: مطبَّق ومُختبَر** — commit منفصل عن إصلاحي التجاوز. ملف واحد: `site-main/office.html`.

## 1) التعديل

```diff
 @media(max-width:480px){
   .top-tabs button{flex:1 1 100%}
 }
-@media(max-width:360px){
-  .gov-header .gh-grid{gap:4px;padding:0 6px}
-  .gov-header .gh-ar{height:44px}
-  .gov-header .gh-bird{height:40px}
-  .gov-header .gh-en{height:38px}
+@media(max-width:375px){
+  .gov-header .gh-grid{gap:4px;padding:0 6px;padding-inline-start:58px}
+  .gov-header .gh-ar{height:34px}
+  .gov-header .gh-bird{height:31px}
+  .gov-header .gh-en{height:29px}
+}
+@media(min-width:376px) and (max-width:768px){
+  .gov-header .gh-grid{padding-inline-start:58px}
 }
```

- الرقعة: `patches/office-fab-320.diff` (`f7a9e327…`)، و`git apply -R --check` ناجح.
- `office.html`: `c52cd004…` → `96ee5681…`.
- نسخة مرجعية قبل التطبيق: `_backups/office.html.bak-preFAB` (`c52cd004…`).
- التراجع: `git apply -R -p1 patches/office-fab-320.diff`.

**لماذا `padding-inline-start`؟** الحشو في RTL: `inline-end` = يسار، و`inline-start` = يمين —
أي أن `padding-inline-end` (المحاولة الأولى) كانت تدفع الجهة الخطأ فبقي التداخل.

## 2) القياس بعد التطبيق (Chromium 158/Blink)

| العرض | مساحة التداخل | التجاوز الأفقي | ارتفاع الرأس | عرض `gh-ar` | الزر |
|---|---|---|---|---|---|
| 280 | **0** | **0** | 129 | 62 | 44×44 قابل للنقر |
| 300 | 0 | 0 | 129 | 62 | قابل للنقر |
| **320** | **0** (كان 1848px²) | 0 | 129 | 62 | قابل للنقر |
| 360 | 0 | 0 | 111 | 62 | قابل للنقر |
| **361** | **0** (كان 1584px²) | 0 | 111 | 62 | قابل للنقر |
| **375** | **0** | 0 | 111 | 62 | قابل للنقر |
| **376** | **0** | 0 | 127 | 91 | قابل للنقر |
| 390 / 414 / 480 | 0 | 0 | 127 | 91 | قابل للنقر |
| 618 | 0 | 0 | 147 | 116 | قابل للنقر |
| 700 / **768** | **0** (كان 1584px²) | 0 | 126 | 116 | قابل للنقر |
| 769 / 820 / 1024 | 0 | 0 | 180 / 156 | 165 | مخفي (`display:none` صميمي) |

السطر المحجوز: 58px = 44px عرض الزر + 12px هامشه الأيمن + 2px فاصل.

## 3) الاختبار الوظيفي

- إصابة الزر في `elementFromPoint` عند كل عرض ≥280 و≤768 ✔
- فتح الدرج بالنقر عند 320: `body.v74-drawer-open` = true، والدرج ظهر داخل الشاشة
  (`x=64`, `w=256`, `inView=true`).
- `pageErrors = []` في كل العروض.

## 4) الأدلة

- `qa/screenshots/office-fab-fix-{280,320,375,376,768}.png` — بعد التطبيق.
- `qa/screenshots/office-fab-e1-320.png` و`office-fab-twotier-320.png` — قبل التطبيق (حقن CSS).
- `qa/office-fab-fix.json` — القياسات الخام.
- `qa/office-fab-320-proposal.md` — التحليل والمقارنة بين البدائل.

## 5) تحفظات

Chromium 158/Blink، NSS بديلة (stub)، خط Cairo لا Tahoma/Arial، جلسة مدير اصطناعية
(`ops.office.auth=admin`)؛ لم يُختبر Safari/iOS ولا جهاز حقيقي. لا نشر.
