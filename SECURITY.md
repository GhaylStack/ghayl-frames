# Security · الأمان

[Report a vulnerability privately](https://github.com/GhaylStack/ghayl-frames/security/advisories/new) through GitHub Security. Include the release or commit, OS, browser, the affected import/export path, expected behavior and a minimal synthetic example. Do not attach personal projects, original audio, tokens or login details. Please keep security reports out of public issues.

The latest stable release is the maintenance target. Test fixes against the standalone download and the matching CLI. Record affected versions, mitigation and upgrade steps when publishing a fix.

## Local data

The editor processes files in the browser. Autosave uses IndexedDB on the current origin and profile. Other applications served on the same origin share this trust boundary. A draft or a .ghayl download can contain the original recording and images. These files are not encrypted. Disable autosave on shared profiles and remove unwanted drafts. Clearing browser storage can delete all recovery copies.

## الإبلاغ عن ثغرة

[أرسل بلاغًا خاصًا](https://github.com/GhaylStack/ghayl-frames/security/advisories/new) مع رقم الإصدار والنظام والمتصفح وطريقة إعادة المشكلة بمثال اصطناعي. لا تنشر تفاصيل الثغرة في البلاغات العامة ولا ترفق مشاريع حقيقية أو مفاتيح أو بيانات دخول. تستهدف الإصلاحات أحدث إصدار مستقر.

تستخدم المسودات مساحة تخزين المتصفح المشتركة مع الصفحات على الأصل نفسه. قد تحتوي المسودات وملفات المشروع على التسجيل والصور الأصلية بلا تشفير. عطّل الحفظ التلقائي على الأجهزة المشتركة، واحذف المسودات الحساسة بعد تنزيل نسخة خاصة.
