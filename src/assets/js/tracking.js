(function () {
  'use strict';

  var config = window.__TRACKING_CONFIG__ || {};
  var conversionId = typeof config.conversionId === 'string' ? config.conversionId.trim() : '';
  var labels = config.labels && typeof config.labels === 'object' ? config.labels : {};
  var isAdsEnabled = /^AW-\d+/.test(conversionId);

  // منع تكرار إرسال نفس الحدث خلال 2000ms لتفادي احتساب النقرة المزدوجة
  var lastTrackedMap = Object.create(null);
  var DEBOUNCE_MS = 2000;

  // تهيئة gtag.js بأمان فقط إذا كان conversionId مفعلاً ولم يتم حقنه مسبقاً
  if (isAdsEnabled) {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', conversionId);
    }

    var existingGtagScript = document.querySelector('script[src*="googletagmanager.com/gtag/js"]');
    if (!existingGtagScript) {
      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(conversionId);
      document.head.appendChild(script);
    }
  }

  /**
   * إرسال حدث التحويل إلى Google Ads مع منع التكرار واستخدام transport_type: 'beacon'
   * @param {'call'|'whatsapp'|'form_whatsapp'} type
   * @returns {boolean}
   */
  window.trackGoogleConversion = function (type) {
    if (!isAdsEnabled) return false;
    if (type !== 'call' && type !== 'whatsapp' && type !== 'form_whatsapp') return false;

    var label = typeof labels[type] === 'string' ? labels[type].trim() : '';
    if (type === 'form_whatsapp' && !label && typeof labels.whatsapp === 'string') {
      label = labels.whatsapp.trim();
    }
    if (!label) return false;

    var now = Date.now();
    if (lastTrackedMap[type] && now - lastTrackedMap[type] < DEBOUNCE_MS) {
      return false;
    }
    lastTrackedMap[type] = now;

    if (typeof window.gtag === 'function') {
      window.gtag('event', 'conversion', {
        send_to: conversionId + '/' + label,
        transport_type: 'beacon'
      });
      return true;
    }
    return false;
  };

  // مستمع النقر المركزي (Capture & Passive بدون preventDefault)
  document.addEventListener('click', function (event) {
    if (!event.target || typeof event.target.closest !== 'function') return;
    var link = event.target.closest('a');
    if (!link) return;

    // استثناء المطور الصارم قبل أي فحص آخر
    if (
      link.getAttribute('data-no-track') === 'true' ||
      link.hasAttribute('data-no-track') ||
      link.closest('[data-no-track="true"]')
    ) {
      return;
    }

    // استثناء الأرقام المحظورة ديناميكياً من الإعدادات المركزية
    var rawHref = (link.getAttribute('href') || link.href || '').trim();
    if (!rawHref) return;
    var lowerHref = rawHref.toLowerCase();
    var cleanNumbers = rawHref.replace(/\D/g, '');
    var excluded = (window.__TRACKING_CONFIG__ && Array.isArray(window.__TRACKING_CONFIG__.excludedPhones))
      ? window.__TRACKING_CONFIG__.excludedPhones
      : [];

    if (excluded.some(function (num) {
      var cleanEx = String(num || '').replace(/\D/g, '');
      return cleanEx && cleanNumbers.indexOf(cleanEx) !== -1;
    })) {
      return;
    }

    // معالجة تحويلات اتصال العميل
    if (lowerHref.indexOf('tel:') === 0) {
      window.trackGoogleConversion('call');
      return;
    }

    // معالجة تحويلات واتساب العميل
    if (
      lowerHref.indexOf('wa.me') !== -1 ||
      lowerHref.indexOf('api.whatsapp.com') !== -1 ||
      lowerHref.indexOf('whatsapp.com/send') !== -1 ||
      lowerHref.indexOf('whatsapp://') === 0
    ) {
      window.trackGoogleConversion('whatsapp');
      return;
    }
  }, { capture: true, passive: true });
})();
