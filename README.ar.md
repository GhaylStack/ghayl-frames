<p align="center"><a href="https://ghaylstack.github.io/frames/?lang=ar"><img src="branding/cover-ar.svg" width="100%" alt="غيل فريمز · حوّل نصّك إلى فيديو بالعربية أو الإنجليزية"></a></p>

<p align="center"><a href="README.md">English</a> · <a href="https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=ar"><strong>افتح المحرّر</strong></a> · <a href="https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/Ghayl-Frames-1.3.0.zip">نزّل حزمة ZIP</a> · <a href="https://ghaylstack.github.io/frames/docs/ar/">دليل الاستخدام</a> · <a href="https://github.com/GhaylStack/ghayl-frames/releases/tag/v1.3.0">الإصدار 1.3.0</a></p>

اكتب نصًّا قصيرًا، وحدّد مدة كل مشهد، وأضف صورك وتعليقك الصوتي. افتح **Ghayl-Frames.html** بعد فك الضغط للتحرير دون اتصال. يعمل المحرّر من المتصفح دون حساب أو تثبيت.

## جرّب غيل فريمز 1.3

ابدأ بفيديو أو بأحد ستة قوالب. قصّ مقاطعك وأضف طبقات نص متحركة واضبط التعليق والموسيقى والمؤثرات كلًّا على حدة. تحرّك بإطار واحد، وخصّص الانتقالات ومنحنيات الحركة واستورد ترجمة SRT وعدّلها وادمجها في الفيديو. اختر دقة تصل إلى 4K وثلاث درجات للجودة.

عند انقطاع العمل، افتح آخر مسودة أو استعد الحفظ السابق كنسخة مستقلة. للبحث دون اتصال افتح **docs/ar/index.html** من الحزمة.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="branding/editor-ar-dark.png">
  <img src="branding/editor-ar-light.png" width="100%" alt="محرّر غيل فريمز بالعربية مع شريط المشاهد">
</picture>

[المظهر الفاتح](branding/editor-ar-light.png) · [المظهر الداكن](branding/editor-ar-dark.png)

اختر المشهد الثاني من قالب إطلاق المنتج وجرّب انتقال المسح. حرّك المؤشر إلى الثانية السادسة واضغط المقص. ينقسم المشهد إلى جزأين ويبقى طول الفيديو ١٣ ثانية.

| جرّب القالب | مشروع للتعديل | المقاس والوقت |
| --- | --- | --- |
| [إطلاق منتج](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=ar&template=launch) | [العربية](examples/launch-ar.json) · [English](examples/launch-en.json) | أفقي · ١٣ ثانية |
| [شرح أوامر Git](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=ar&template=tutorial) | [العربية](examples/tutorial-ar.json) · [English](examples/tutorial-en.json) | أفقي · ١٨ ثانية |
| [قصة صباح عُماني](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=ar&template=story) | [العربية](examples/story-ar.json) · [English](examples/story-en.json) | عمودي · ١٣ ثانية |

[شاهد المثال العربي](https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/Ghayl-Frames-AR.mp4) · [بصمات التحقق](https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/SHA256SUMS.txt)

## احفظ عملك

اختر **حفظ المشروع** لتنزيل ملف ‎.ghayl مع التعليق الصوتي، أو ملف JSON إذا كان المشروع صامتًا. افتح **المسودات** لاستكمال عملك في المتصفح نفسه. نزّل نسخة قبل مسح بيانات الموقع. تستطيع حفظ صورة PNG أو نص المشاهد الموقّت بصيغة SRT. يدعم تسجيل الفيديو MP4 أو WebM حسب المتصفح، ويتطلّب إبقاء الصفحة ظاهرة. استخدم التصدير المحلي لإنتاج MP4 بمعدّل ثابت قدره ٣٠ إطارًا في الثانية.

## التشغيل البرمجي

من داخل المجلّد المستخرج، استخدم Node.js 22.19 أو أحدث. تعمل الأوامر التالية دون تثبيت حزم إضافية.

~~~sh
node cli.mjs init lesson.json --lang ar --template tutorial
node cli.mjs check lesson.json
node cli.mjs build lesson.json player
node cli.mjs srt lesson.json lesson.srt
~~~

افتح ملف index.html داخل player. لإنتاج MP4 ثبّت Chrome وFFmpeg ثم نفّذ الأمرين التاليين.

~~~sh
npm install --ignore-scripts
node cli.mjs render lesson.json lesson.mp4
~~~

[صيغة المشروع](docs/format.md) · [دليل الوكيل البرمجي](agent/ghayl-frames/SKILL.md) · [الاختبارات](test/) · [ملاحظات الإصدار](RELEASE.md)

[ترخيص MIT](LICENSE) · [سجل التغييرات](CHANGELOG.md) · [الدعم](SUPPORT.md) · [المساهمة](CONTRIBUTING.md) · [الأمان](SECURITY.md)
