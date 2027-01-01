# P1 — مدخل سجل التعديل (branch.html) — مذكرة الرقعة

**النطاق:** مدخل جدول التعديل فقط. لا CSS (P2) ولا إتاحة (P3) ولا نشر.

| البند | القيمة |
|---|---|
| الملف الوحيد المعدَّل | `site-main/branch.html` |
| الأسطر المضافة | 6 (صفر حذف، صفر تعديل) |
| `branch.html` قبل | `c7ac5fa21d9adeaff5e5c73d2c98cce2a608edc0d56cf681e7de4be8b6b446e6` (455,892 بايت) |
| `branch.html` بعد | `efb055553c12d852518f794afbe13cbc5602c9c780adc5b7609a7a8d9e7cf342` (456,592 بايت) |
| ملف الرقعة | `patches/phase3-p1-entry.diff` — `2717cc841ef913d12a2f7ec36efcb69923a76d155c5da686061875971dbe5183` |
| تطبيق | `git apply -p1 patches/phase3-p1-entry.diff` (تم التحقق بـ`patch -p1 --dry-run`) |
| تراجع | `git apply -R -p1 patches/phase3-p1-entry.diff` |

## النسخة المرجعية قبل الرقعة
الأصل غير المعدَّل محفوظ داخل الأرشيف غير الممسوس:
`hajjah-v164-v165 (1) (2).zip → hajjah-v164-v165 (1)/stage-m2/site-main/branch.html`
بصمته `c7ac5fa2…` (مُعاد إنتاجه بالاستخراج والتحقق بالبصمة).

## ما تضيفه الرقعة
شريط واحد `#editEntryBar` بين صندوق العنوان وشريط البحث، بزرّين يستدعيان الدالة الموجودة `openEditList(kind)` كما هي:
- `openEditList('retail')` → «سجل التعديل — تجزئة»
- `openEditList('wholesale')` → «سجل التعديل — جملة»

## التحقق من قيم kind (قبل التنفيذ)
- القيمتان الصالحتان هما `'retail'` و`'wholesale'` تحديدًا؛ سطر 1288: `kind === 'retail' ? DB.retail : DB.wholesale` — أي قيمة أخرى تسقط **بصمت** إلى الجملة.
- العنوان (1281) يتبع نفس المنطق: `retail` → «تجزئة» وإلا → «جملة».
- `autoSaveRow` يكتب في المصفوفتين فعليًا: `upsertRecord(DB.retail, …, 'تجزئة')` و`upsertRecord(DB.wholesale, …, 'جملة')` ⇒ زرّان منفصلان هما التمثيل الصحيح.
- كلا المصفوفتين بنفس شكل السجل (id, cid, date, gov, type, brand, unit, weight, price, merchant, phone, notes, _kind) ⇒ الجدول ذو 11 عمودًا يعرضهما بلا فروق.
- قائمة فارغة: `renderEditListPage` يتعامل معها (`empty-state`) بلا خطأ.

## سبب الموضع (مرئي على الهاتف)
- v70 (الأسطر 687–693) تخفي على ≤768: `.form-title`, `.office-form`, `.table-toolbar`, `.note` — و`.br-row-actions` (849) يقع **داخل** `.office-form` ⇒ أي زر هناك غير مرئي على الهاتف.
- صندوق `.prevalent-report-title-box` **مرئي على الشاشة** (السطر 569 يخفيه في الطباعة فقط).
- إثبات توازن الوسوم: `.office-form` يُفتح 837 ويُغلق 860 (عمق 0)، والإدراج في 871 ⇒ **خارج** `.office-form` وداخل `.form-body`.
- `no-print` ⇒ يختفي في الطباعة (السطر 567).
- لا قاعدة شاشة تخفي `.btn-sm` أو `.edit-entry-bar`.
- CSP السطر 6 يسمح بـ`script-src 'self' 'unsafe-inline'` ⇒ `onclick` المضمّن يعمل، و`style-src` يسمح بالأنماط المضمّنة.
- `openEditList` معرَّفة على المستوى الأعلى (السطر 1278، بلا إزاحة) داخل سكربت عادي ⇒ متاحة للمعالج المضمّن.

## ما تم التحقق منه فعليًا (ساكن فقط)
1. الرقعة تُطبَّق نظيفًا على نسخة أصلية (`patch -p1 --dry-run` = OK).
2. بايت-دقيق: `pre + 700 بايت مُدرجة == post` (تحقق برمجي).
3. كتل `<script>` **متطابقة** قبل/بعد ⇒ لا تغيير في منطق JavaScript.
4. المعرّفات: أُضيف `editEntryBar` فقط (فريد، مرة واحدة)، ولم يُحذف أي معرّف.
5. الأحداث: أُضيف `openEditList('retail')` و`openEditList('wholesale')` فقط، ولم يُحذف أي معالج. أسماء الدوال بلا أي فرق.
6. توازن الوسوم داخل الكتلة: `<div>` 1/1، `<button>` 2/2.

## ما لم يُنفَّذ (لا يجوز اعتباره ناجحًا)
- **لا اختبار متصفح** ولا Playwright: لم يُنقر الزرّان فعليًا، ولم يُتحقق بصريًا من الترتيب عند 320/390/768/1280.
- لم يُختبر على Safari/iOS ولا مع قارئ شاشة.
- لم يُنشر الملف ولم يُفعّل على أي بيئة.

## قرارات معلَّقة للمالك
- نص الزرّين وتنسيقهما (حجم/لون) قد يُعاد ضبطه في رقعة CSS (P2).
- `min-height:44px` مضبوط مضمّنًا هنا لتكون الأزرار صالحة للمس فورًا؛ يمكن نقله إلى الورقة في P2.

---

## تحديث بعد اعتماد P1 + تنفيذ D2
- طُبِّقت P1 على نسخة العمل: `site-main/branch.html` → `efb05555…` (الأصل `c7ac5fa2…`).
- تم نقل `branch.html.bak` إلى `_backups/` (انظر `patches/d2-deploy-hygiene-notes.md`).
- رقعة P1 بقيت مستقلة في `patches/phase3-p1-entry.diff`، ورقعة D2 مستقلة في `patches/d2-deploy-hygiene.diff`.
- نتائج التنفيذ (jsdom، وليس متصفحًا): `qa/p1-results.md` — 9/9.
- قائمة اختبار Chrome اليدوي: `qa/p1-chrome-manual-checklist.md` (لم تُنفَّذ).
