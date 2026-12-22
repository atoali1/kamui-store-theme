# Kamui Store — تخصيص مباشر لثيم رائد (Twig) في سلة

نقل تصميم كاموي إلى ثيم **رائد Twig** عبر محرري CSS وJavaScript الرسميين في سلة فقط — بدون تعديل ملفات الثيم.

| الملف | الوصف |
|---|---|
| `kamui.css` | الكود الجاهز للصق في «تخصيص باستخدام CSS» |
| `kamui.js` | الكود الجاهز للصق في «تخصيص باستخدام JavaScript» (بدون وسم `<script>`) |
| `kamui.config.json` | الروابط، مصادر أشرطة المنتجات، واتساب، صور البانر، تشغيل/إيقاف الأقسام |
| `INSTALL.md` | خطوات التثبيت والتفعيل |
| `ROLLBACK.md` | التراجع |
| `COMPATIBILITY.md` | تقرير التوافق والقيود |
| `screenshots/` | لقطات المعاينة (فاتح وداكن، كمبيوتر وجوال) ومقارنة مع التصميم الأصلي |
| `src/` | المصدر (css/js مقسمة حسب الوحدة) |
| `tools/build.mjs` | يبني `kamui.css` و`kamui.js` من `src/` |
| `tools/publish-cdn.sh` | يرفع البناء إلى فرع `salla-direct-customization` ويطبع روابط jsDelivr |
| `docs/CONVENTIONS.md` | محددات DOM لرائد Twig وقواعد الكود |

## البناء
```bash
node tools/build.mjs
```

## الأصول (Assets)
- صور التصميم: `https://cdn.jsdelivr.net/gh/atoali1/kamui-store-theme@fba2b85/public/assets/kamui/` (مثبتة على commit).
- صور الرئيسية (الهيرو، خلفيات الأقسام، بطاقات الفئات): `homeImages` في `kamui.config.json` = `https://cdn.jsdelivr.net/gh/atoali1/kamui-store-theme@63edd69/assets/home-v2`. النص جزء من الصورة نفسها، ونفس الملف للوضعين الفاتح والداكن. تتولد من `../kamui-store-images/generate.py` بتركيب صور الشخصيات الأصلية (تكبير وقص فقط، بدون أي تغيير على شكل الشخصية وبدون توليد بالذكاء الاصطناعي).
  - `bg-section-*-stage.webp` و`-stage-mobile.webp`: خلفيات الأقسام؛ البطاقات تتراكب على جزئها السفلي.
  - `cat-*-tile.webp`: بطاقات العدد على الجوال (3 أعمدة).
- كل الروابط HTTPS ومثبتة على commit، فلا تتغير بتحديث المستودع.
- بديل مستقبلي: رفع الصور إلى مكتبة وسائط سلة وتعديل `assetBase` و`homeImages` في `kamui.config.json` ثم إعادة البناء واللصق.

## الأمان
- لا أسرار ولا مفاتيح في الكود. كل النصوص الديناميكية تُدرج كنص (`textContent`) لا كـ HTML.
- كل الأنماط محصورة تحت `html:not(.kamui-off)`، وكل العناصر المحقونة تحمل `data-kamui-injected`.
