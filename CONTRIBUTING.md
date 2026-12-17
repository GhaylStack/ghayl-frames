# Contributing · المساهمة

Use a branch from main and a small reproducible case. Change the source fragments, then regenerate the standalone pages. Keep Arabic and English labels together. Use synthetic examples and preserve old projects. Keep imported filenames out of executable paths.

~~~sh
npm ci --ignore-scripts
node build.mjs
node build.mjs --check
npm test
npm run test:browser
node test/film.mjs
~~~

Use Node 22.19+ and Chrome for the browser check. The film check uses FFmpeg and ffprobe. See the [format](docs/format.md) and [test plan](TESTING.md). Verify both directions, keyboard focus, light and dark themes, mobile widths and offline use. Describe checks actually run and outstanding gaps. Report vulnerabilities [privately](SECURITY.md).

ابدأ بفرع من main ومثال صغير. عدّل ملفات المصدر ثم أعد البناء بالأوامر السابقة. اختبر الاتجاهين واللغتين ولوحة المفاتيح والمقاسات الصغيرة والعمل دون اتصال. لا ترفع ملفات شخصية. وضّح الاختبارات المنفّذة وحدودها، واتبع [سياسة الأمان](SECURITY.md).
