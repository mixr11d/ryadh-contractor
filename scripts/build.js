import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const srcDir = path.join(rootDir, 'src');
const pagesDir = path.join(srcDir, 'pages');
const componentsDir = path.join(srcDir, 'components');
const assetsSrcDir = path.join(srcDir, 'assets');
const imagesSrcDir = path.join(rootDir, 'images');
const configPath = path.join(srcDir, 'data', 'site-config.json');
const distDir = path.join(rootDir, 'dist');

/**
 * تهريب النصوص لاستخدامها بأمان داخل التعبيرات النمطية (RegExp)
 */
function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * قراءة ملف نصي بصيغة UTF-8
 */
function readTextFile(filePath, fallback = '') {
  if (!fs.existsSync(filePath)) return fallback;
  return fs.readFileSync(filePath, 'utf8');
}

/**
 * نسخ مجلد بالكامل مع الحفاظ التام على أسماء الملفات وحالة الأحرف والامتدادات
 */
function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * تفعيل الرابط النشط داخل الهيدر عبر دمج active في سمة class وإضافة aria-current="page"
 * دون تكرار سمة class
 */
function activateHeaderLinks(headerHtml, routePath) {
  if (!routePath || routePath === '/404.html') return headerHtml;

  const escapedRoute = escapeRegExp(routePath);
  const anchorRegex = new RegExp(
    `<a\\b([^>]*?)\\bhref=(["'])${escapedRoute}\\2([^>]*)>`,
    'gi'
  );

  return headerHtml.replace(anchorRegex, (fullMatch, before, quote, after) => {
    let attrs = `${before}href=${quote}${routePath}${quote}${after}`;

    if (/\bclass=(["'])([^"']*)\1/i.test(attrs)) {
      attrs = attrs.replace(/\bclass=(["'])([^"']*)\1/i, (m, q, cls) => {
        const updated = /\bactive\b/.test(cls) ? cls : `${cls} active`.trim();
        return `class=${q}${updated}${q}`;
      });
    } else {
      attrs = `${attrs} class="active"`;
    }

    if (!/\baria-current=/i.test(attrs)) {
      attrs = `${attrs} aria-current="page"`;
    }

    return `<a${attrs}>`;
  });
}

/**
 * ترميز المسافات في مسارات الصور داخل HTML و CSS بـ %20 فقط دون المساس بالملف الفيزيائي
 */
function encodeImageSpacesInHtml(html) {
  return html
    .replace(/(\b(?:src|href|content)=["'][^"']*\/images\/[^"']*)(["'])/gi, (m, p1, quote) => {
      return `${p1.replace(/ /g, '%20')}${quote}`;
    })
    .replace(/(url\(\s*['"]?[^)'"]*\/images\/[^)'"]*['"]?\s*\))/gi, (m) => {
      return m.replace(/ /g, '%20');
    });
}

/**
 * إزالة أي حقن يدوي مكرر لأكواد التتبع أو ملفات JS قبل الحقن المركزي
 */
function stripDuplicateScripts(html) {
  let output = html;

  // إزالة سكربتات gtag.js اليدوية إن وجدت
  output = output.replace(
    /<script\b[^>]*\bsrc=["']https:\/\/www\.googletagmanager\.com\/gtag\/js[^"']*["'][^>]*>\s*<\/script>/gi,
    ''
  );
  output = output.replace(
    /<script\b[^>]*>[\s\S]*?window\.dataLayer\s*=\s*window\.dataLayer[\s\S]*?gtag\s*\(\s*['"]config['"][\s\S]*?<\/script>/gi,
    ''
  );

  // إزالة أي تعريف مكرر لـ __TRACKING_CONFIG__
  output = output.replace(
    /<script\b[^>]*>[\s\S]*?window\.__TRACKING_CONFIG__\s*=[\s\S]*?<\/script>/gi,
    ''
  );

  // إزالة أي استدعاء سابق لـ tracking.js أو site.js
  output = output.replace(
    /<script\b[^>]*\bsrc=["']\/assets\/js\/(?:tracking|site)\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi,
    ''
  );

  return output;
}

/**
 * توليد وسم gtag.js الرسمي لـ <head> إذا كان conversionId مفعلاً
 */
function buildGoogleAdsHeadSnippet(conversionId) {
  const cleanId = String(conversionId || '').trim();
  if (!/^AW-\d+/.test(cleanId)) return '';

  return [
    `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(cleanId)}"></script>`,
    `<script>`,
    `  window.dataLayer = window.dataLayer || [];`,
    `  function gtag(){dataLayer.push(arguments);}`,
    `  gtag('js', new Date());`,
    `  gtag('config', ${JSON.stringify(cleanId)});`,
    `</script>`
  ].join('\n  ');
}

/**
 * توليد كائن الإعدادات المركزية واستدعاء ملفات JS مع كسر الكاش
 */
function buildTrackingFooterSnippet(config, buildVersion) {
  const trackingPayload = {
    conversionId: String(config.googleAds?.conversionId || '').trim(),
    labels: {
      call: String(config.googleAds?.labels?.call || '').trim(),
      whatsapp: String(config.googleAds?.labels?.whatsapp || '').trim(),
      form_whatsapp: String(config.googleAds?.labels?.form_whatsapp || '').trim()
    },
    whatsappNumber: String(config.whatsappNumber || '').trim(),
    whatsappMessage: String(config.whatsappMessage || '').trim(),
    excludedPhones: Array.isArray(config.excludedPhones) ? config.excludedPhones : []
  };

  return [
    `<script>window.__TRACKING_CONFIG__ = ${JSON.stringify(trackingPayload)};</script>`,
    `<script src="/assets/js/tracking.js?v=${buildVersion}"></script>`,
    `<script src="/assets/js/site.js?v=${buildVersion}"></script>`
  ].join('\n  ');
}

/**
 * تطبيق الاستبدالات المركزية عبر replaceAll لكافة القيم
 */
function applyReplacements(template, replacements) {
  let result = template;
  for (const [token, value] of Object.entries(replacements)) {
    result = result.replaceAll(token, String(value ?? ''));
  }
  return result;
}

/**
 * بناء ملف sitemap.xml آلياً من الصفحات الفعلية فقط (بدون 404.html)
 */
function generateSitemapXml(routes, cleanDomain) {
  const today = new Date().toISOString().split('T')[0];
  const urlsXml = routes
    .map((route) => {
      const loc = route === '/' ? `${cleanDomain}/` : `${cleanDomain}${route}`;
      const priority = route === '/' ? '1.0' : route === '/contact/' ? '0.9' : '0.8';
      return [
        '  <url>',
        `    <loc>${loc}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${priority}</priority>`,
        '  </url>'
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    '</urlset>',
    ''
  ].join('\n');
}

function build() {
  if (!fs.existsSync(configPath)) {
    throw new Error(`ملف الإعدادات غير موجود: ${configPath}`);
  }

  const buildVersion = Date.now();
  const config = JSON.parse(readTextFile(configPath));
  const cleanDomain = String(config.domain || '').trim().replace(/\/+$/, '');

  // 1. تنظيف مجلد dist بالكامل قبل البناء
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distDir, { recursive: true });

  // 2. قراءة المكونات المشتركة
  const rawHeader = readTextFile(path.join(componentsDir, 'header.html'));
  const rawFooter = readTextFile(path.join(componentsDir, 'footer.html'));
  const rawFloating = readTextFile(path.join(componentsDir, 'floating-buttons.html'));

  // 3. نسخ الأصول والصور
  copyDirRecursive(assetsSrcDir, path.join(distDir, 'assets'));
  copyDirRecursive(imagesSrcDir, path.join(distDir, 'images'));

  // ترميز المسافات في CSS المنسوخ إن وجدت مسارات صور تحتوي مسافات
  const distCssPath = path.join(distDir, 'assets', 'css', 'style.css');
  if (fs.existsSync(distCssPath)) {
    const cssText = readTextFile(distCssPath);
    fs.writeFileSync(
      distCssPath,
      cssText.replace(/(url\(\s*['"]?[^)'"]*\/images\/[^)'"]*['"]?\s*\))/gi, (m) => m.replace(/ /g, '%20')),
      'utf8'
    );
  }

  // 4. نسخ صورة الـ OG المعتمدة إلى جذر dist/
  const ogImageFile = String(config.assets?.ogImage || 'paner.jpeg').trim();
  const ogFromRoot = path.join(rootDir, ogImageFile);
  const ogFromImages = path.join(imagesSrcDir, ogImageFile);
  const ogDest = path.join(distDir, ogImageFile);
  if (fs.existsSync(ogFromRoot)) {
    fs.copyFileSync(ogFromRoot, ogDest);
  } else if (fs.existsSync(ogFromImages)) {
    fs.copyFileSync(ogFromImages, ogDest);
  }

  // 5. نسخ ملفات التهيئة إلى جذر dist/
  const rootConfigFiles = ['robots.txt', '_headers', '_redirects'];
  for (const fileName of rootConfigFiles) {
    const srcFile = path.join(rootDir, fileName);
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(distDir, fileName));
    }
  }

  // تحديث الدومين في robots.txt إن وجد
  const distRobotsPath = path.join(distDir, 'robots.txt');
  if (fs.existsSync(distRobotsPath)) {
    const robotsText = readTextFile(distRobotsPath).replaceAll('{{DOMAIN}}', cleanDomain);
    fs.writeFileSync(distRobotsPath, robotsText, 'utf8');
  }

  // 6. تجهيز المتغيرات المركزية الموحدة
  const baseReplacements = {
    '{{BUSINESS_NAME}}': config.businessName || '',
    '{{SHORT_NAME}}': config.shortName || '',
    '{{DESCRIPTION}}': config.description || '',
    '{{CITY}}': config.city || 'الرياض',
    '{{FOCUS_AREA}}': config.focusArea || 'شمال الرياض',
    '{{PHONE}}': config.phone || '',
    '{{PHONE_INTL}}': config.phoneInternational || '',
    '{{WHATSAPP_NUMBER}}': config.whatsappNumber || '',
    '{{WHATSAPP_MESSAGE}}': config.whatsappMessage || '',
    '{{WHATSAPP_MESSAGE_ENCODED}}': encodeURIComponent(config.whatsappMessage || ''),
    '{{FREE_INSPECTION_TEXT}}': config.freeInspectionText || '',
    '{{WARRANTY}}': config.warranty || '',
    '{{DOMAIN}}': cleanDomain,
    '{{LOGO_URL}}': config.assets?.logo || '',
    '{{BANNER_URL}}': config.assets?.banner || '',
    '{{OG_IMAGE_FILE}}': ogImageFile,
    '{{OG_IMAGE_URL}}': `${cleanDomain}/${encodeURIComponent(ogImageFile).replace(/%2F/g, '/')}`,
    '{{DEV_NAME}}': config.developer?.name || '',
    '{{DEV_WHATSAPP}}': config.developer?.whatsappNumber || '',
    '{{DEV_WHATSAPP_MESSAGE_ENCODED}}': encodeURIComponent(config.developer?.whatsappMessage || ''),
    '{{CURRENT_YEAR}}': String(new Date().getFullYear()),
    '{{BUILD_VERSION}}': String(buildVersion)
  };

  const googleAdsHeadSnippet = buildGoogleAdsHeadSnippet(config.googleAds?.conversionId);
  const trackingFooterSnippet = buildTrackingFooterSnippet(config, buildVersion);

  // 7. بناء صفحات HTML في مسارات مجلدات نظيفة (باستثناء 404.html)
  const sitemapRoutes = [];
  if (fs.existsSync(pagesDir)) {
    const pageFiles = fs
      .readdirSync(pagesDir)
      .filter((name) => name.toLowerCase().endsWith('.html'))
      .sort();

    for (const fileName of pageFiles) {
      const srcPagePath = path.join(pagesDir, fileName);
      let html = readTextFile(srcPagePath);

      const baseName = fileName.replace(/\.html$/i, '');
      const isIndex = baseName.toLowerCase() === 'index';
      const is404 = baseName === '404';

      const routePath = isIndex ? '/' : is404 ? '/404.html' : `/${baseName}/`;
      const canonicalUrl = isIndex
        ? `${cleanDomain}/`
        : is404
        ? `${cleanDomain}/404.html`
        : `${cleanDomain}/${baseName}/`;

      if (!is404) {
        sitemapRoutes.push(routePath);
      }

      // تفعيل الرابط النشط في الهيدر
      const activeHeader = activateHeaderLinks(rawHeader, routePath);

      // دمج المكونات
      html = html
        .replaceAll('<!-- {{HEADER}} -->', activeHeader)
        .replaceAll('<!-- {{FOOTER}} -->', rawFooter)
        .replaceAll('<!-- {{FLOATING_BUTTONS}} -->', rawFloating)
        .replaceAll('<!-- {{CANONICAL_URL}} -->', canonicalUrl)
        .replaceAll('{{CANONICAL_URL}}', canonicalUrl);

      // تنظيف أي سكربتات تتبع مكررة قبل الحقن
      html = stripDuplicateScripts(html);

      // حقن Google Ads في <head>
      if (html.includes('<!-- {{GOOGLE_ADS_HEAD}} -->')) {
        html = html.replaceAll('<!-- {{GOOGLE_ADS_HEAD}} -->', googleAdsHeadSnippet);
      } else if (googleAdsHeadSnippet && /<\/head>/i.test(html)) {
        html = html.replace(/<\/head>/i, `  ${googleAdsHeadSnippet}\n</head>`);
      }

      // حقن كائن التتبع وملفات JS قبل </body>
      if (html.includes('<!-- {{TRACKING_CONFIG}} -->')) {
        html = html.replaceAll('<!-- {{TRACKING_CONFIG}} -->', trackingFooterSnippet);
      } else if (/<\/body>/i.test(html)) {
        html = html.replace(/<\/body>/i, `  ${trackingFooterSnippet}\n</body>`);
      }

      // كسر الكاش لملف style.css تلقائياً
      html = html.replace(
        /(\bhref=["']\/assets\/css\/style\.css)(?:\?v=[^"']*)?(["'])/gi,
        `$1?v=${buildVersion}$2`
      );

      // استبدال كافة المتغيرات المركزية
      html = applyReplacements(html, baseReplacements);

      // ترميز المسافات في روابط الصور بـ %20
      html = encodeImageSpacesInHtml(html);

      // تحديد مسار الإخراج النظيف
      let outPath;
      if (isIndex) {
        outPath = path.join(distDir, 'index.html');
      } else if (is404) {
        outPath = path.join(distDir, '404.html');
      } else {
        const cleanSubDir = path.join(distDir, baseName);
        fs.mkdirSync(cleanSubDir, { recursive: true });
        outPath = path.join(cleanSubDir, 'index.html');
      }

      fs.writeFileSync(outPath, html, 'utf8');
    }
  }

  // 8. توليد sitemap.xml آلياً
  const sitemapXml = generateSitemapXml(sitemapRoutes, cleanDomain);
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`✅ تم البناء بنجاح! الإصدار: ${buildVersion}`);
  console.log(`📄 عدد الصفحات المبنية: ${sitemapRoutes.length + (fs.existsSync(path.join(distDir, '404.html')) ? 1 : 0)}`);
  console.log(`🗺️ تم توليد sitemap.xml يحتوي على ${sitemapRoutes.length} مسار نظيف.`);
}

build();
