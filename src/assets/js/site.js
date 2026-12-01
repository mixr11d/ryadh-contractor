(function () {
  'use strict';

  var trackingConfig = window.__TRACKING_CONFIG__ || {};

  // ======================== 1. قائمة الجوال الجانبية ========================
  var mobileMenuBtn = document.getElementById('mobileMenuBtn');
  var mobileMenuClose = document.getElementById('mobileMenuClose');
  var mobileNavDrawer = document.getElementById('mobileNavDrawer');
  var mobileNavBackdrop = document.getElementById('mobileNavBackdrop');

  function openMobileMenu() {
    if (!mobileNavDrawer || !mobileNavBackdrop) return;
    mobileNavDrawer.classList.add('is-open');
    mobileNavDrawer.setAttribute('aria-hidden', 'false');
    mobileNavBackdrop.hidden = false;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileMenu() {
    if (!mobileNavDrawer || !mobileNavBackdrop) return;
    mobileNavDrawer.classList.remove('is-open');
    mobileNavDrawer.setAttribute('aria-hidden', 'true');
    mobileNavBackdrop.hidden = true;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', openMobileMenu);
  }
  if (mobileMenuClose) {
    mobileMenuClose.addEventListener('click', closeMobileMenu);
  }
  if (mobileNavBackdrop) {
    mobileNavBackdrop.addEventListener('click', closeMobileMenu);
  }
  if (mobileNavDrawer) {
    mobileNavDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMobileMenu);
    });
  }

  // ======================== 2. القوائم المنسدلة لسطح المكتب ========================
  var dropdownItems = document.querySelectorAll('.nav-item--has-sub');
  dropdownItems.forEach(function (item) {
    var btn = item.querySelector('.nav-dropdown-btn');
    if (!btn) return;
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var willOpen = !item.classList.contains('is-open');
      dropdownItems.forEach(function (other) {
        other.classList.remove('is-open');
        var otherBtn = other.querySelector('.nav-dropdown-btn');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.addEventListener('click', function () {
    dropdownItems.forEach(function (item) {
      item.classList.remove('is-open');
      var btn = item.querySelector('.nav-dropdown-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  });

  // ======================== 3. زر الصعود للأعلى (يسار الشاشة) ========================
  var scrollTopBtn = document.getElementById('scrollTopBtn');
  if (scrollTopBtn) {
    var toggleScrollBtn = function () {
      if (window.scrollY > 350) {
        scrollTopBtn.classList.add('is-visible');
      } else {
        scrollTopBtn.classList.remove('is-visible');
      }
    };
    window.addEventListener('scroll', toggleScrollBtn, { passive: true });
    toggleScrollBtn();

    scrollTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ======================== 4. أكورديون الأسئلة الشائعة ========================
  var faqButtons = document.querySelectorAll('.faq-question');
  faqButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parent = btn.closest('.faq-item');
      if (!parent) return;
      var isOpen = parent.classList.contains('is-open');
      parent.classList.toggle('is-open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });

  // ======================== 5. معرض الصور المكبر (Lightbox) ========================
  var galleryCards = document.querySelectorAll('.gallery-card img');
  if (galleryCards.length > 0) {
    var modal = document.createElement('div');
    modal.className = 'lightbox-modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML =
      '<div class="lightbox-modal__content">' +
      '<button type="button" class="lightbox-modal__close" aria-label="إغلاق الصورة">×</button>' +
      '<img src="" alt="" class="lightbox-modal__img" />' +
      '<p class="lightbox-modal__caption"></p>' +
      '</div>';
    document.body.appendChild(modal);

    var modalImg = modal.querySelector('.lightbox-modal__img');
    var modalCaption = modal.querySelector('.lightbox-modal__caption');
    var modalClose = modal.querySelector('.lightbox-modal__close');

    var closeModal = function () {
      modal.hidden = true;
      modalImg.src = '';
    };

    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });

    galleryCards.forEach(function (img) {
      img.addEventListener('click', function () {
        modalImg.src = img.currentSrc || img.src;
        modalImg.alt = img.alt || '';
        modalCaption.textContent = img.alt || '';
        modal.hidden = false;
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeMobileMenu();
        closeModal();
      }
    });
  } else {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMobileMenu();
    });
  }

  // ======================== 6. نموذج طلب الخدمة السريع عبر الواتساب ========================
  function setFieldError(field, message) {
    if (!field) return;
    var group = field.closest('.form-group');
    var errEl = group ? group.querySelector('.form-error') : null;
    if (message) {
      field.classList.add('is-invalid');
      if (errEl) errEl.textContent = message;
    } else {
      field.classList.remove('is-invalid');
      if (errEl) errEl.textContent = '';
    }
  }

  function isValidSaudiPhone(raw) {
    var digits = String(raw || '').replace(/\D/g, '');
    return /^(05\d{8}|5\d{8}|9665\d{8})$/.test(digits);
  }

  var whatsappForms = document.querySelectorAll('form[data-whatsapp-form="true"]');
  whatsappForms.forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var nameInput = form.querySelector('[name="name"]');
      var phoneInput = form.querySelector('[name="phone"]');
      var serviceInput = form.querySelector('[name="service"]');
      var districtInput = form.querySelector('[name="district"]');
      var notesInput = form.querySelector('[name="notes"]');
      var statusEl = form.querySelector('.form-status');

      var isValid = true;
      var nameVal = nameInput ? nameInput.value.trim() : '';
      var phoneVal = phoneInput ? phoneInput.value.trim() : '';
      var serviceVal = serviceInput ? serviceInput.value.trim() : '';
      var districtVal = districtInput ? districtInput.value.trim() : '';
      var notesVal = notesInput ? notesInput.value.trim() : '';

      if (nameVal.length < 2) {
        setFieldError(nameInput, 'يرجى كتابة الاسم الكامل.');
        isValid = false;
      } else {
        setFieldError(nameInput, '');
      }

      if (!isValidSaudiPhone(phoneVal)) {
        setFieldError(phoneInput, 'يرجى إدخال رقم جوال سعودي صحيح يبدأ بـ 05.');
        isValid = false;
      } else {
        setFieldError(phoneInput, '');
      }

      if (serviceInput && !serviceVal) {
        setFieldError(serviceInput, 'يرجى اختيار الخدمة المطلوبة.');
        isValid = false;
      } else if (serviceInput) {
        setFieldError(serviceInput, '');
      }

      if (!isValid) {
        if (statusEl) {
          statusEl.className = 'form-status is-error';
          statusEl.textContent = 'يرجى التحقق من الحقول المطلوبة قبل الإرسال.';
        }
        return;
      }

      var targetWa = String(trackingConfig.whatsappNumber || '').replace(/\D/g, '');
      if (!targetWa) {
        if (statusEl) {
          statusEl.className = 'form-status is-error';
          statusEl.textContent = 'تعذر العثور على رقم الواتساب في الإعدادات.';
        }
        return;
      }

      var baseGreeting = typeof trackingConfig.whatsappMessage === 'string' && trackingConfig.whatsappMessage.trim()
        ? trackingConfig.whatsappMessage.trim()
        : 'السلام عليكم، جيتك من قوقل لطلب خدمة';

      var lines = [
        baseGreeting,
        'الاسم: ' + nameVal,
        'رقم الجوال: ' + phoneVal,
        'الخدمة المطلوبة: ' + (serviceVal || 'غير محدد'),
        'الحي في الرياض: ' + (districtVal || 'غير محدد')
      ];
      if (notesVal) {
        lines.push('التفاصيل: ' + notesVal);
      }

      var waUrl = 'https://wa.me/' + targetWa + '?text=' + encodeURIComponent(lines.join('\n'));

      // إطلاق تحويل Google Ads أولاً عند نجاح التحقق
      if (typeof window.trackGoogleConversion === 'function') {
        window.trackGoogleConversion('form_whatsapp');
      }

      if (statusEl) {
        statusEl.className = 'form-status is-success';
        statusEl.textContent = 'تم تجهيز طلبك بنجاح، جاري تحويلك إلى واتساب...';
      }

      // فتح رابط واتساب دون تمرير 'noopener' كمعامل ثالث لمنع فتح تبويبين
      var win = window.open(waUrl, '_blank');
      if (win) {
        try {
          win.opener = null;
        } catch (err) {
          // تجاهل في حال تقييد المتصفح
        }
      } else {
        setTimeout(function () {
          window.location.href = waUrl;
        }, 250);
      }
    });
  });
})();
