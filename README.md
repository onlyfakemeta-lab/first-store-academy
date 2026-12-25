# first-store-academy

كورس Shopify بالعربي: موقع ثابت (30 درساً) مع طلب وفاتورة (`api/join.js`) ومساعد ذكي لأسئلة Shopify (`api/chat.js`).

- `DATABASE_URL`: قاعدة Postgres (الجداول في `schema.sql`).
- المساعد يستخدم Vercel AI Gateway بتوثيق المشروع نفسه (بدون مفتاح). ترتيب النماذج والحدود في `api/chat.js`.
- روابط الدفع: `payUrls` في `assets/js/common.js`، رابط لكل مبلغ.
- الفيديوهات في `videos/`.
- مرشد الزائر: `assets/js/guide.js`، وتسجيلاته في `assets/audio/guide/`.
- أكواد الخصم في جدول `promo_codes` بقاعدة البيانات.
- الدروس تفتح بعد تأكيد الدفع من صفحة `admin.html`، وكلمة سرها في متغير البيئة `ADMIN_KEY`.
- إشعارات سلاك (دخول وخروج الزوار والطلبات الجديدة) تعمل عند ضبط متغير البيئة `SLACK_WEBHOOK_URL`.
