# Ayeneh 8.0 · آینه

A Persian, right-to-left collection of 20 self-reflection exercises. It includes a 72-question archetype exercise, six illustrated storytelling scenes, a four-axis preference exercise and 17 short questionnaires. Reports offer practical suggestions and optional anonymous sharing.

[Try Ayeneh in Persian](https://ayeneh-72.barsham.chatgpt.site) · [معرفی فارسی](#persian)

These exercises are intended for personal reflection. They have no diagnostic purpose and have not been independently validated.

## Run a local copy

Use Node.js 22.13 or newer and npm. The included Cloudflare D1 configuration is for local development. Run these commands in a fresh checkout.

```sh
npm ci
npm run db:local
node -e "require('node:fs').writeFileSync('.dev.vars', 'RESULT_LINK_SIGNING_KEY=' + require('node:crypto').randomBytes(32).toString('hex') + '\\n', {flag:'wx',mode:0o600})"
npm run dev
```

Open http://127.0.0.1:5173. Use synthetic responses for testing. Keep the generated signing key private and stable. Replacing it breaks existing links. The key generation command refuses to overwrite an existing file.

## Check the project

```sh
npm test
npm run typecheck
npm run build
```

The tests use synthetic records and in-memory databases. The migrations in drizzle create empty tables. The code in lib contains scoring, persistence, link verification and export logic.

## Privacy and deployment

This public source snapshot excludes production credentials, hosting identifiers, spreadsheet details, records and repository history. The owner export HTTP route is disabled. The reference export logic requires a trusted authentication layer that strips client-supplied identity headers and verifies the owner. Do not expose it directly. No Google Sheets automation is bundled.

Before deploying your own instance, configure your own database, secret, HTTPS origin in lib/result-links.ts and origin expectations in the tests. Adapt the Persian privacy notice, placeholder contact, consent wording and deletion process to your actual storage. Check how your hosting provider handles visitor IP headers. Review access controls, rate limits and retention before collecting any real responses.

Anyone with an original detailed questionnaire or story URL can view that report, including responses and the submitted name. Share the anonymous summary link instead. Never put live URLs, IP addresses or personal records in issues, commits or screenshots.

## Materials

Noto font notices and licence terms are in public/fonts/OFL.txt. Dependencies retain their own licences. This snapshot does not grant a separate open-source or content licence. Check rights to questionnaire text and artwork before redistribution. The preference exercise is independent of the official MBTI assessment.

<h2 id="persian" dir="rtl">آینه، مجموعهٔ تمرین‌های خودشناسی</h2>
<div dir="rtl">

آینه یک پروژهٔ شخصی فارسی‌زبان با ۲۰ تمرین خودشناسی است. می‌توانید از پرسش‌نامهٔ ۷۲ سؤالی کهن‌الگوها شروع کنید، برای شش تصویر داستان بسازید، چهار طیف ترجیحات خود را بشناسید یا یکی از ۱۷ تمرین کوتاه را انجام دهید. هر گزارش پیشنهادهایی برای تمرین در زندگی روزمره دارد.

نتیجه را می‌توانید بدون ثبت آنلاین ببینید. اگر تصمیم به ذخیره گرفتید، برای دیگران فقط پیوند خلاصهٔ بدون نام را بفرستید. پیوند کامل پرسش‌نامهٔ اصلی و داستان‌ها، نام و پاسخ‌های ثبت‌شده را نشان می‌دهد.

این تمرین‌ها کاربرد تشخیصی ندارند و اعتبار علمی آن‌ها به‌طور مستقل بررسی نشده است. برای اجرای محلی، راهنمای ابتدای صفحه را دنبال کنید. اطلاعات شرکت‌کنندگان و تنظیمات خصوصی سرویس در این مخزن قرار ندارند.

</div>
