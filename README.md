# مقاول الدهانات والديكورات والترميم الأفضل في الرياض

موقع ثابت متعدد الصفحات (SSG) مبني بـ HTML5 و CSS3 و Vanilla JavaScript ومحرك بناء Node.js خالص، ومُهيأ للنشر الفوري على **Cloudflare Pages** وتحويل زيارات إعلانات الجوال في الرياض (مع تركيز على شمال الرياض) إلى اتصالات مباشرة ورسائل واتساب.

## هيكل المشروع
```text
├── images/                  # صور الأعمال والشعار والبانر وصورة OG
├── scripts/
│   └── build.js             # محرك البناء الثابت (Vanilla Node.js ESM)
├── src/
│   ├── assets/
│   │   ├── css/style.css    # التصميم الكامل (كحلي #172536 + ذهبي #C5A46D + عاجي)
│   │   └── js/
│   │       ├── tracking.js  # محرك تتبع Google Ads المركزي
│   │       └── site.js      # تفاعلات الواجهة ونموذج الواتساب
│   ├── components/
│   │   ├── header.html
│   │   ├── footer.html
│   │   └── floating-buttons.html
│   ├── data/
│   │   └── site-config.json # مصدر الحقيقة الموحد لجميع البيانات والتتبع
│   └── pages/               # صفحات الموقع (15 صفحة)
├── _headers
├── _redirects
├── robots.txt
└── package.json
