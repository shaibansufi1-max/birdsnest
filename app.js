/* ============================================================
   BIRDS NEST RESORT — landing page + events page behaviour
   Vanilla JS, no dependencies.

   Reads settings from window.BIRDSNEST_CONFIG (config.js):
     - heroVideoUrl   paste the hero video link here (direct file or YouTube)
     - whatsappNumber / phoneNumber
     - metaPixelId    Meta Pixel for lead tracking

   Nothing a visitor types is stored or sent anywhere except the
   WhatsApp message they choose to send by tapping the button.
   ============================================================ */
(function () {
  'use strict';

  var cfg = window.BIRDSNEST_CONFIG || {};
  var waNumber = String(cfg.whatsappNumber || '919004485525').replace(/\D/g, '');
  var telHref = 'tel:' + String(cfg.phoneNumber || '+919004485525').replace(/[^\d+]/g, '');
  var DEFAULT_MSG = 'Hi Birds Nest Resort, I\u2019d like to check availability for a stay.';
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ==========================================================
     Tracking — Meta Pixel (optional) + callable window.bnTrack
     ========================================================== */

  function initPixel() {
    var id = String(cfg.metaPixelId || '').trim();
    if (!id) return;

    // Standard Meta Pixel loader (skipped if the pixel is already on the page)
    if (!window.fbq) {
      var fbq = window.fbq = function () {
        if (fbq.callMethod) { fbq.callMethod.apply(fbq, arguments); }
        else { fbq.queue.push(arguments); }
      };
      if (!window._fbq) { window._fbq = fbq; }
      fbq.push = fbq;
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.queue = [];

      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      var first = document.getElementsByTagName('script')[0];
      if (first && first.parentNode) { first.parentNode.insertBefore(s, first); }
      else { document.head.appendChild(s); }
    }

    window.fbq('init', id);
    window.fbq('track', 'PageView');
  }

  // Landing-page events we send to Meta. Each one fires:
  //   - a custom event with the same name (whatsapp_click, call_click, form_submit)
  //   - the matching standard event (Contact / Lead)
  // so you can optimise your ad set on whichever you prefer.
  var STANDARD_EVENT = {
    form_submit: 'Lead',
    whatsapp_click: 'Contact',
    call_click: 'Contact'
  };

  function bnTrack(name, params) {
    var data = params || {};
    try {
      if (typeof window.fbq === 'function') {
        window.fbq('trackCustom', name, data);
        if (STANDARD_EVENT[name]) { window.fbq('track', STANDARD_EVENT[name], data); }
      }
      (window.bnEvents = window.bnEvents || []).push({ name: name, params: data, at: Date.now() });
    } catch (err) { /* tracking must never block a click or a form */ }
  }
  window.bnTrack = bnTrack;

  function sourceFor(el) {
    var host = el.closest('section, header, footer, .sticky-cta');
    if (!host) { return 'page'; }
    if (host.id) { return host.id; }
    return host.classList.contains('sticky-cta') ? 'sticky_bar' : host.tagName.toLowerCase();
  }

  function initClickTracking() {
    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || typeof target.closest !== 'function') { return; }

      var wa = target.closest('a[data-wa]');
      if (wa) {
        bnTrack('whatsapp_click', {
          content_name: 'WhatsApp',
          source: sourceFor(wa),
          link_text: (wa.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70)
        });
        return;
      }

      var call = target.closest('a[data-call]');
      if (call) {
        bnTrack('call_click', { content_name: 'Phone call', source: sourceFor(call) });
      }
    });
  }

  /* ==========================================================
     WhatsApp + phone links
     ========================================================== */

  function waUrl(msg) {
    return 'https://wa.me/' + waNumber + '?text=' + encodeURIComponent(msg || DEFAULT_MSG);
  }

  function initContactLinks() {
    $$('a[data-wa]').forEach(function (a) {
      a.href = waUrl(a.getAttribute('data-wa-msg'));
    });
    $$('a[data-call]').forEach(function (a) { a.href = telHref; });
  }

  /* ==========================================================
     Header: mobile menu + sticky state + active nav link
     ========================================================== */

  function initMenu() {
    var btn = $('#menuBtn');
    var menu = $('#mobileMenu');
    if (!btn || !menu) { return; }

    function setOpen(open, restoreFocus) {
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) {
        var first = $('a', menu);
        if (first) { first.focus(); }
      } else if (restoreFocus) {
        btn.focus();
      }
    }

    btn.addEventListener('click', function () {
      setOpen(btn.getAttribute('aria-expanded') !== 'true', false);
    });

    menu.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (a) { setOpen(false, false); }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        setOpen(false, true);
      }
    });

    document.addEventListener('click', function (e) {
      if (btn.getAttribute('aria-expanded') !== 'true') { return; }
      if (!menu.contains(e.target) && !btn.contains(e.target)) { setOpen(false, false); }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1040 && btn.getAttribute('aria-expanded') === 'true') {
        setOpen(false, false);
      }
    });
  }

  function initScrollState() {
    var head = $('#siteHead');
    var links = $$('.nav a[href^="#"]');
    var sections = links.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);
    var ticking = false;

    function update() {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;

      if (head) { head.classList.toggle('is-stuck', y > 24); }
      if (!sections.length) { return; }

      var probe = y + window.innerHeight * 0.34;
      var current = '';
      sections.forEach(function (sec) {
        if (sec.getBoundingClientRect().top + y <= probe) { current = sec.id; }
      });

      var doc = document.documentElement;
      if (window.innerHeight + y >= doc.scrollHeight - 4) {
        current = sections[sections.length - 1].id;
      }

      links.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + current);
      });
    }

    function onScroll() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  /* ==========================================================
     Scroll reveal (progressive: content is visible without JS)
     ========================================================== */

  function initReveal() {
    var els = $$('[data-reveal]');
    if (!els.length || reduceMotion || !('IntersectionObserver' in window)) { return; }

    document.documentElement.classList.add('has-reveal');

    // Gentle stagger for elements that sit side by side
    els.forEach(function (el) {
      var parent = el.parentNode;
      if (!parent) { return; }
      var sibs = Array.prototype.filter.call(parent.children, function (n) {
        return n.hasAttribute && n.hasAttribute('data-reveal');
      });
      var i = sibs.indexOf(el);
      if (i > 0) { el.style.setProperty('--d', Math.min(i, 5) * 80 + 'ms'); }
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) { return; }
        var el = entry.target;
        io.unobserve(el);
        el.classList.add('is-in');
        var delay = parseInt(el.style.getPropertyValue('--d'), 10) || 0;
        // Once revealed, hand the element back to its own styles so
        // hover transitions are not delayed by the reveal timing.
        window.setTimeout(function () {
          el.removeAttribute('data-reveal');
          el.style.removeProperty('--d');
        }, delay + 850);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

    els.forEach(function (el) { io.observe(el); });
  }

  /* ==========================================================
     Hero video — mounted from config.heroVideoUrl
     ========================================================== */

  function youtubeId(url) {
    var m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
    return m ? m[1] : '';
  }

  function mountEmbed(media, id) {
    var box = $('#heroEmbed', media);
    if (!box) { return; }
    var frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) +
      '?autoplay=1&mute=1&loop=1&playlist=' + encodeURIComponent(id) +
      '&controls=0&playsinline=1&modestbranding=1&rel=0&iv_load_policy=3&disablekb=1&fs=0';
    frame.title = 'Birds Nest Resort';
    frame.allow = 'autoplay; encrypted-media';
    frame.setAttribute('tabindex', '-1');
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    frame.addEventListener('load', function () {
      box.hidden = false;
      // Wait one frame so the opacity transition runs
      window.requestAnimationFrame(function () { media.classList.add('has-embed'); });
    });
    box.appendChild(frame);
    // If the embed never loads (blocked network), the poster stays as-is.
  }

  function mountVideo(media, url) {
    var video = $('#heroVideo', media);
    if (!video) { return; }

    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.src = url;

    function show() {
      media.classList.add('has-video');
      video.style.removeProperty('opacity');
    }

    function fail() {
      // Broken or unreachable file → go back to the poster.
      media.classList.remove('has-video');
      try { video.pause(); } catch (e) { /* ignore */ }
      video.removeAttribute('src');
      try { video.load(); } catch (e) { /* ignore */ }
    }

    function start() {
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { /* autoplay refused → poster stays */ });
      }
    }

    video.addEventListener('playing', show);
    video.addEventListener('error', fail);
    video.addEventListener('canplay', start, { once: true });
    video.addEventListener('loadeddata', start, { once: true });
    try { video.load(); } catch (e) { /* ignore */ }
    start();
  }

  function initHeroVideo() {
    var url = String(cfg.heroVideoUrl || '').trim();
    var media = $('#heroMedia');
    if (!url || !media) { return; }
    if (reduceMotion) { return; } // respect the visitor's motion preference

    var id = youtubeId(url);
    if (id) { mountEmbed(media, id); }
    else { mountVideo(media, url); }
  }

  /* ==========================================================
     Forms → validated → WhatsApp message
     ========================================================== */

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function initDates() {
    var today = todayISO();
    $$('input[type="date"]').forEach(function (input) { input.min = today; });
  }

  // Returns the clean 10-digit Indian mobile number, or "" if invalid.
  function normalisePhone(raw) {
    var d = String(raw || '').replace(/\D/g, '');
    if (d.length === 12 && d.indexOf('91') === 0) { d = d.slice(2); }
    if (d.length === 11 && d.charAt(0) === '0') { d = d.slice(1); }
    return /^[6-9]\d{9}$/.test(d) ? d : '';
  }

  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) { return iso || ''; }
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    try {
      return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return d.toDateString();
    }
  }

  function validateField(input) {
    var name = input.name;
    var value = (input.value || '').trim();

    if (name === 'name') {
      return value.length >= 2 ? '' : 'Please tell us your name.';
    }
    if (name === 'phone') {
      return normalisePhone(value) ? '' : 'Enter a valid 10-digit mobile number.';
    }
    if (name === 'eventType') {
      return value ? '' : 'Choose the type of gathering.';
    }
    if (name === 'guests') {
      if (value) { return ''; }
      return input.getAttribute('data-err-msg') || 'Select the number of guests.';
    }
    if (name === 'date') {
      if (!value) {
        return input.required ? (input.getAttribute('data-err-msg') || 'Choose a date.') : '';
      }
      if (value < todayISO()) { return 'Pick today or a later date.'; }
      return '';
    }
    return '';
  }

  function setFieldError(input, message) {
    var field = input.closest('.field');
    var err = field ? $('[data-err="' + input.name + '"]', field) : null;

    if (field) { field.classList.toggle('is-invalid', !!message); }
    if (message) { input.setAttribute('aria-invalid', 'true'); }
    else { input.removeAttribute('aria-invalid'); }

    if (err) {
      if (!err.id) { err.id = (input.form ? input.form.id : 'f') + '-' + input.name + '-err'; }
      input.setAttribute('aria-describedby', err.id);
      err.textContent = message || '';
    }
  }

  // Builds the WhatsApp text for each form type.
  function composeAvailability(d) {
    var lines = [
      'Hi Birds Nest Resort, I\u2019d like to check availability.',
      '',
      'Name: ' + d.name,
      'Mobile: ' + d.phone,
      'Check-in: ' + prettyDate(d.date),
      'Guests: ' + d.guests
    ];
    return lines.join('\n');
  }

  function composeEvents(d) {
    var lines = [
      'Hi Birds Nest Resort, I\u2019d like to plan an event.',
      '',
      'Name: ' + d.name,
      'Mobile: ' + d.phone,
      'Type of gathering: ' + d.eventType,
      'Approx. guests: ' + d.guests
    ];
    if (d.date) { lines.push('Preferred date: ' + prettyDate(d.date)); }
    if (d.notes) { lines.push('Notes: ' + d.notes); }
    return lines.join('\n');
  }

  function openWhatsApp(url) {
    var win = null;
    try { win = window.open(url, '_blank', 'noopener'); } catch (e) { win = null; }
    if (!win) {
      // Popup blocked → navigate this tab instead (WhatsApp opens its app / web)
      try { window.location.href = url; } catch (e2) { /* ignore */ }
    }
  }

  function initForms() {
    $$('form[data-form]').forEach(function (form) {
      var type = form.getAttribute('data-form');
      var status = $('[data-msg]', form);
      var controls = $$('input, select, textarea', form).filter(function (c) {
        return c.name && !c.disabled;
      });

      // Clear a field's error as soon as the visitor edits it
      controls.forEach(function (input) {
        var evt = input.tagName === 'SELECT' || input.type === 'date' ? 'input' : 'input';
        input.addEventListener(evt, function () {
          if (input.getAttribute('aria-invalid') === 'true') { setFieldError(input, ''); }
        });
        input.addEventListener('change', function () {
          if (input.getAttribute('aria-invalid') === 'true') { setFieldError(input, ''); }
        });
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        var data = {};
        var firstInvalid = null;
        controls.forEach(function (input) {
          var msg = validateField(input);
          setFieldError(input, msg);
          if (msg && !firstInvalid) { firstInvalid = input; }
          data[input.name] = (input.value || '').trim();
        });

        if (firstInvalid) {
          if (status) { status.textContent = ''; }
          firstInvalid.focus();
          return;
        }

        data.phone = normalisePhone(data.phone);
        var message;
        if (type === 'events') {
          message = composeEvents(data);
        } else {
          message = composeAvailability(data);
        }

        var url = waUrl(message);
        var trackParams = { content_name: type, guests: data.guests };
        if (type === 'events') { trackParams.event_type = data.eventType; }

        if (status) {
          status.innerHTML = '';
          status.appendChild(document.createTextNode('Opening WhatsApp with your details\u2026 If nothing opens, '));
          var fallback = document.createElement('a');
          fallback.href = url;
          fallback.target = '_blank';
          fallback.rel = 'noopener';
          fallback.textContent = 'tap here to send';
          fallback.addEventListener('click', function () {
            bnTrack('whatsapp_click', { content_name: 'WhatsApp (form fallback)', source: type });
          });
          status.appendChild(fallback);
          status.appendChild(document.createTextNode('.'));
        }

        bnTrack('form_submit', trackParams);
        openWhatsApp(url);
      });
    });
  }

  /* ==========================================================
     Boot
     ========================================================== */

  initPixel();
  initContactLinks();
  initMenu();
  initScrollState();
  initReveal();
  initHeroVideo();
  initDates();
  initForms();
  initClickTracking();
})();
