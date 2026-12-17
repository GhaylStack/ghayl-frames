# Verification · التحقق

Run the commands in [Contributing](CONTRIBUTING.md). Use a clean profile and an extracted archive. Verify the offline editor with the network disabled. Confirm that an old JSON project and a narrated .ghayl project open, save and reopen. Inspect exported media with ffprobe. Check that the title, image, soundtrack, volume and duration survive a round trip. A passing build alone does not establish device support.

اختبر الحزمة بعد فكّها بملف تعريف متصفح نظيف دون اتصال. افتح ملف JSON قديمًا وملفًا صوتيًا مضمّنًا بمشروع غيل. تأكد بعد الحفظ وإعادة الفتح من العنوان والصورة والصوت والمستوى والتوقيت وافحص الفيديو بأداة ffprobe.

## Browser matrix · المتصفحات

~~~sh
node node_modules/playwright-core/cli.js install --only-shell chromium firefox webkit
npm run test:engines
~~~

The compatibility job runs all three engines on Windows, Ubuntu and macOS. It serves the built HTML from an ephemeral loopback port. Each isolated profile exercises closing without a manual download, byte-for-byte audio recovery, opening the previous save as a copy, two simultaneous editors, 40 scenes and a missing recorder. The separate Chrome job tests an actual offline download and decodes the video. The film test checks frame count, audio, duration, motion and fast start. See the [workflow runs](https://github.com/GhaylStack/ghayl-frames/actions/workflows/frames.yml) for platform-specific results. A simulated viewport does not certify physical devices.

يشغّل الفحص المحرّكات الثلاثة على ويندوز ولينكس وماك. يتحقق من الصوت بعد إغلاق الصفحة وتعارض التعديلات واستعادة نسخة سابقة وإدارة ٤٠ مشهدًا. يفحص اختبار Chrome المستقل تنزيل الفيديو وتشغيله. لا تمثّل محاكاة عرض الهاتف اختبارًا على جهاز فعلي.

Run node test/studio.mjs with Chrome, FFmpeg and ffprobe. It generates a test clip and tones, saves and recovers a mixed project, checks the offline player, records in Chrome, and inspects local 1080p and short 4K exports.
