# Project format v1 · صيغة المشروع

Projects are UTF-8 JSON. Use a portable filename ending in .json. Both the editor and command line share core.js. Titles, scene text and names are plain text. You can generate the same format with a script or coding assistant using [this guide](../agent/ghayl-frames/SKILL.md).

يقرأ المحرّر وأداة الأوامر ملفات JSON بترميز UTF-8. اكتب المحتوى كنص عادي. تستطيع إنشاء مشروع ببرنامج أو وكيل برمجي وفق [دليل إنشاء المشاهد](../agent/ghayl-frames/SKILL.md).

~~~json
{
  "version": 1,
  "name": "دقيقة تقنية",
  "lang": "ar",
  "format": "wide",
  "theme": "lagoon",
  "scenes": [
    {"title": "أين التغيير؟", "body": "راجع الملفات قبل الحفظ.", "seconds": 3, "style": "title"},
    {"title": "حالة الملفات", "body": "git status --short", "seconds": 4, "style": "code"}
  ]
}
~~~

| Field | Values | المعنى |
| --- | --- | --- |
| version | 1 | إصدار الصيغة |
| name | 1–80 UTF-16 units | اسم المشروع الظاهر في الفيديو |
| lang | ar, en | اتجاه تصميم المشاهد |
| format | wide 1280×720, vertical 720×1280, square 1080×1080 | أبعاد البكسل |
| theme | lagoon, dusk, paper | الألوان |
| scenes | 1–40 entries in play order | المشاهد بترتيب التشغيل |
| title | 1–100 UTF-16 units | عنوان مطلوب |
| body | 0–380 UTF-16 units | النص مطلوب ويمكن أن يكون فارغًا |
| seconds | integer 1–30 | المدة بالثواني |
| style | title, steps, quote, code | تخطيط المشهد |
| image | optional base64 data URL for image/png, image/jpeg, image/webp | صورة مضمّنة اختيارية |

Each scene begins when the previous one ends. At a boundary the next scene is active. The video file ends after exactly 30 frames per second of timeline duration in the CLI exporter. Browser recording follows wall time and can drop frames. The soundtrack is an external file. Unknown properties are dropped on normalization. Keep the complete project under 16 MiB.

يبدأ المشهد التالي فور نهاية السابق. يصدّر أمر render ثلاثين إطارًا لكل ثانية، بينما يعتمد التسجيل الفوري على سرعة الجهاز. يُحفظ الصوت منفصلًا. تُهمَل الحقول غير المعروفة عند القراءة. احتفظ بحجم المشروع دون ١٦ ميبيبايت.

### Developer checks · اختبارات التطوير

~~~sh
npm install --ignore-scripts
node build.mjs
npm test
npm run test:browser
node test/film.mjs
~~~

Run these in the extracted folder with Node.js 22.19+, Chrome, FFmpeg and ffprobe. The build recreates both standalone pages from the source fragments. The browser check uses mobile emulation and desktop Chrome. The last check encodes a six-second Arabic clip in a temporary folder and inspects the result, including its audio track.

شغّل الأوامر من مجلد المشروع بعد تثبيت البرامج. يبني الأمر الثاني صفحتي العرض والتحرير. يفحص الاختبار الواجهة بمقاس هاتف وبمقاس حاسوب في Chrome. يصنع الاختبار الأخير مقطعًا مدّته ست ثوانٍ في مجلّد مؤقت ويتحقّق من الصورة والصوت.
