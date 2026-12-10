/* Zerano Automation — interactions */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  doc.classList.remove('no-js');

  /* ---------- Page transitions ---------- */
  var curtain = document.querySelector('.curtain');
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    var href = a.getAttribute('href');
    if (!href || href.charAt(0) === '#' || a.target === '_blank' || a.hasAttribute('download')) return;
    if (/^(mailto:|tel:|https?:|\/\/)/i.test(href)) return;
    if (!curtain || reduce) return;
    e.preventDefault();
    document.body.classList.remove('menu-open');
    curtain.classList.add('leaving');
    void curtain.offsetWidth;
    curtain.classList.add('go');
    setTimeout(function () { window.location.href = href; }, 720);
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && curtain) { curtain.classList.remove('leaving', 'go'); curtain.style.animation = 'none'; curtain.style.transform = 'translateY(-101%)'; }
  });

  /* ---------- Logo fallback ---------- */
  document.querySelectorAll('.brand-mark img').forEach(function (img) {
    function fail() { img.parentNode.classList.add('no-logo'); }
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* ---------- Header: glass on scroll, hide on scroll down ---------- */
  var header = document.querySelector('.site-header');
  var bar = document.querySelector('.progress');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', y > 30);
      header.classList.toggle('hide', y > lastY && y > 500 && !document.body.classList.contains('menu-open'));
    }
    if (bar) {
      var h = doc.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var burger = document.querySelector('.burger');
  if (burger) burger.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else revealEls.forEach(function (el) { el.classList.add('in'); });

  /* ---------- Counters ---------- */
  var counters = document.querySelectorAll('[data-count]');
  function runCounter(el) {
    var end = parseFloat(el.getAttribute('data-count')), dur = 1800, t0 = null;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    reduce ? (el.textContent = end) : requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { runCounter(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else counters.forEach(runCounter);

  /* ---------- Cursor spotlight on cards ---------- */
  document.querySelectorAll('.spot').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    });
  });

  /* ---------- 3D tilt + magnetic buttons (desktop only) ---------- */
  if (fine && !reduce) {
    var panel = document.querySelector('[data-tilt]');
    if (panel) {
      var host = panel.parentNode;
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        panel.style.transform = 'rotateY(' + x * 12 + 'deg) rotateX(' + -y * 12 + 'deg)';
      });
      host.addEventListener('pointerleave', function () { panel.style.transform = ''; });
    }
    document.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--bx', (e.clientX - r.left - r.width / 2) * 0.18 + 'px');
        b.style.setProperty('--by', (e.clientY - r.top - r.height / 2) * 0.3 + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
    /* orb parallax */
    var orbs = document.querySelectorAll('.hero .orb, .page-hero .orb');
    window.addEventListener('pointermove', function (e) {
      var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      orbs.forEach(function (o, i) { o.style.translate = x * (40 + i * 25) + 'px ' + y * (40 + i * 25) + 'px'; });
    });
  }

  /* ---------- Word-by-word scroll reveal ---------- */
  document.querySelectorAll('.word-reveal').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(function (w) { return '<span>' + w + '</span>'; }).join(' ');
    var spans = el.querySelectorAll('span');
    function upd() {
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (r.height + vh * 0.35);
      var n = Math.floor(Math.max(0, Math.min(1, p)) * spans.length * 1.15);
      spans.forEach(function (s, i) { s.classList.toggle('on', i < n); });
    }
    window.addEventListener('scroll', upd, { passive: true }); upd();
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('.faq-q').forEach(function (q) {
    q.addEventListener('click', function () {
      var item = q.parentNode, open = item.classList.contains('open');
      item.parentNode.querySelectorAll('.faq-item.open').forEach(function (i) { i.classList.remove('open'); i.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
      if (!open) { item.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
    });
  });

  /* ---------- Work filters ---------- */
  var filters = document.querySelectorAll('.filter');
  filters.forEach(function (f) {
    f.addEventListener('click', function () {
      filters.forEach(function (x) { x.classList.remove('on'); });
      f.classList.add('on');
      var cat = f.getAttribute('data-filter');
      document.querySelectorAll('.work-card').forEach(function (c) {
        var show = cat === 'all' || c.getAttribute('data-cat') === cat;
        c.classList.toggle('hidden', !show);
        if (show) { c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); }
      });
    });
  });

  /* ---------- Before/after sliders ---------- */
  var sliders = document.querySelectorAll('.ba-slider');
  function setPos(s, v) {
    s.style.setProperty('--pos', v + '%');
    s.setAttribute('data-near', v < 14 ? 'left' : v > 86 ? 'right' : '');
  }
  sliders.forEach(function (s) {
    var r = s.querySelector('.ba-range');
    r.addEventListener('input', function () { s._touched = true; setPos(s, r.value); });
  });
  if ('IntersectionObserver' in window && !reduce) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        sio.unobserve(en.target);
        var s = en.target, r = s.querySelector('.ba-range'), t0 = null;
        setTimeout(function () {
          requestAnimationFrame(function step(t) {
            if (s._touched) return;
            if (!t0) t0 = t;
            var p = Math.min((t - t0) / 1800, 1);
            var v = 50 + Math.sin(p * Math.PI * 2) * 22 * (1 - p);
            setPos(s, v); r.value = v;
            if (p < 1) requestAnimationFrame(step);
          });
        }, 500);
      });
    }, { threshold: 0.5 });
    sliders.forEach(function (s) { sio.observe(s); });
  }

  /* ---------- Hide logo strip if no client logos are present ---------- */
  var logoStrip = document.querySelector('.logos');
  if (logoStrip) {
    var imgs = logoStrip.querySelectorAll('img'), loaded = 0, done = 0;
    imgs.forEach(function (img) {
      function fin(ok) { done++; if (ok) loaded++; if (done === imgs.length && !loaded) logoStrip.style.display = 'none'; }
      if (img.complete) fin(img.naturalWidth > 0);
      else { img.addEventListener('load', function () { fin(true); }); img.addEventListener('error', function () { img.style.display = 'none'; fin(false); }); }
    });
  }

  /* ---------- Select label state ---------- */
  document.querySelectorAll('.field select').forEach(function (s) {
    s.addEventListener('change', function () { s.classList.toggle('has-val', !!s.value); });
  });

  /* ---------- Contact form -> Make webhook (same endpoint as original site) ---------- */
  var form = document.getElementById('webhook-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = document.getElementById('submit-btn'), msg = document.getElementById('form-message');
      var label = btn.querySelector('.lbl');
      msg.className = 'form-msg'; btn.setAttribute('disabled', ''); label.textContent = 'Sending...';
      var company = document.getElementById('company').value.trim();
      var service = document.getElementById('service').value;
      var details = document.getElementById('details').value;
      var extra = [];
      if (company) extra.push('Company: ' + company);
      if (service) extra.push('Interested in: ' + service);
      var payload = {
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        details: (extra.length ? extra.join(' | ') + '\n\n' : '') + details,
        company: company,
        service: service
      };
      fetch('https://hook.us1.make.com/fte8xx9zgceu7b6loj4i8op1uxmzomoi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error('bad status');
        form.style.display = 'none';
        document.getElementById('form-success').classList.add('show');
      }).catch(function () {
        btn.removeAttribute('disabled'); label.textContent = 'Submit Project Details';
        msg.className = 'form-msg err'; msg.textContent = 'Something went wrong. Please try again, or email red@zeranoautomation.com.';
      });
    });
  }

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();