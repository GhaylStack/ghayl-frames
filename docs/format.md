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
| seconds | 1/30–30, snapped to 30 fps | المدة بالثواني |
| style | title, steps, quote, code | تخطيط المشهد |
| volume | optional integer 0–100, default 100 | مستوى الصوت للمشروع |
| transition | cut, dissolve, wipe, slide, rise, iris, zoom | انتقال دخول المشهد خلال ١ إلى ٩٠ إطارًا، والافتراضي قطع مباشر |
| image | optional base64 data URL for image/png, image/jpeg, image/webp | صورة مضمّنة اختيارية |

Each scene begins when the previous one ends. At a boundary the next scene is active. The video file ends after exactly 30 frames per second of timeline duration in the CLI exporter. Browser recording follows wall time and can drop frames. JSON keeps the audio external. Transition settings on the first scene are ignored until it moves. Unknown properties are dropped on normalization. Keep the complete project under 16 MiB.

يبدأ المشهد التالي فور نهاية السابق. يصدّر أمر render ثلاثين إطارًا لكل ثانية، بينما يعتمد التسجيل الفوري على سرعة الجهاز. يُحفظ الصوت منفصلًا. تُهمَل الحقول غير المعروفة عند القراءة. احتفظ بحجم المشروع دون ١٦ ميبيبايت.

### Portable projects · ملفات غيل

The original single-audio .ghayl container uses a 16-byte header. ASCII GHF1 precedes three unsigned 32-bit big-endian byte lengths for the project JSON, audio filename and audio data, in that order. Those three sections immediately follow. JSON and the filename use UTF-8. The JSON limit remains 16 MiB. Audio is limited to 96 MiB. The filename is a label, never an extraction path. The CLI writes a generated name with an allowlisted extension. See [portable.js](../portable.js) and the [round-trip tests](../test/core.test.mjs).

يحفظ ملف ‎.ghayl مشروع JSON واسم الملف الصوتي وبياناته الأصلية. لا توجد حماية بكلمة مرور. راجع الملف الصوتي والصور قبل مشاركة المشروع. يتجاهل محرّر 1.0 حقول الصوت والانتقال الجديدة عند قراءة JSON، ويفقدها عند إعادة الحفظ.

### Multi-track files · ملفات المسارات

GHF2 stores the ASCII signature, a big-endian uint32 JSON length, a UTF-8 manifest with project and files, then binary data in order. The first file slot holds optional narration. Each subsequent slot corresponds to a track. Entries are null or [filename, byteCount]. Text layers need no bytes. Tracks use an integer start, offset and length at 30 fps. The video and audio files must be embedded. The 16 MiB JSON limit excludes raw media. Up to 24 extra tracks share 256 MiB. Narration has its own 96 MiB limit.

Tracks are drawn back to front. The kinds are video, voice, music, sfx and text. Volume is 0–100. Text and video use x, y, scale and opacity as percentages. Each key uses a local frame at, a transform and a curve of linear, smooth, in or out. Captions use integer start and end milliseconds and text. Set burn to false for sidecar subtitles. Optional resolution strings are auto, 1080 and 2160. Quality accepts compact, balanced or high.

تُرتّب الطبقات من الخلف إلى الأمام. تُقاس البداية والطول والقص بالإطارات، والترجمة بالملّي ثانية. تتضمن حزمة المشروع الملفات الأصلية. افتحها في الإصدار 1.3 أو أحدث.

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
