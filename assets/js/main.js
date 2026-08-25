/* ==========================================================================
   Filtry Cafe — interaction layer (no dependencies)
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var LQIP = window.LQIP || {};
  var IMG_DIR = 'assets/img/';

  /* ------------------------------------------------------------------
     1. Images: blur-up placeholders + lazy decode
     ------------------------------------------------------------------ */
  function srcOf(key) { return IMG_DIR + key + '.jpg'; }

  // Paint the tiny base64 placeholder immediately so nothing pops in white.
  $$('img[data-src]').forEach(function (img) {
    var key = img.getAttribute('data-src');
    var holder = img.parentElement;
    if (LQIP[key] && holder) {
      holder.style.backgroundImage = 'url(' + LQIP[key] + ')';
      holder.style.backgroundSize = 'cover';
      holder.style.backgroundPosition = 'center';
    }
  });

  function loadImg(img) {
    if (img.dataset.loading) return;
    img.dataset.loading = '1';
    var key = img.getAttribute('data-src');
    var probe = new Image();
    probe.onload = function () {
      img.src = probe.src;
      img.classList.add('is-loaded');
    };
    probe.src = srcOf(key);
  }

  var imgIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { loadImg(e.target); imgIO.unobserve(e.target); }
        });
      }, { rootMargin: '600px 0px' })
    : null;

  $$('img[data-src]').forEach(function (img) {
    if (imgIO) imgIO.observe(img); else loadImg(img);
  });

  // Hero slides use background-image, so preload them by hand.
  var heroSlides = $$('.hero__slide');
  heroSlides.forEach(function (fig) {
    var key = fig.getAttribute('data-img');
    if (LQIP[key]) fig.style.backgroundImage = 'url(' + LQIP[key] + ')';
  });

  /* ------------------------------------------------------------------
     2. Preloader — real progress against the hero images
     ------------------------------------------------------------------ */
  var loader     = $('#loader');
  var loaderFill = $('#loaderFill');
  var loaderPct  = $('#loaderPct');
  var loaderBar  = $('#loaderBar');

  var critical = heroSlides.map(function (f) { return srcOf(f.getAttribute('data-img')); });
  var done = 0, shown = 0, target = 0, finished = false;

  function bump() {
    done++;
    target = Math.min(100, Math.round((done / critical.length) * 100));
  }

  critical.forEach(function (src, i) {
    var im = new Image();
    im.onload = im.onerror = function () {
      bump();
      var fig = heroSlides[i];
      if (fig) fig.style.backgroundImage = 'url(' + src + ')';
    };
    im.src = src;
  });

  // Never hang on a slow network.
  var hardStop = setTimeout(function () { target = 100; }, 6000);
  window.addEventListener('load', function () { target = 100; });

  function tickLoader() {
    shown += (target - shown) * 0.12;
    if (target === 100 && target - shown < 0.6) shown = 100;
    var v = Math.round(shown);
    loaderPct.textContent = v;
    loaderBar.style.width = v + '%';
    // The droplet fills from the bottom up.
    loaderFill.setAttribute('transform', 'translate(0,' + (-1.5 * v) + ')');
    if (v >= 100 && !finished) { finished = true; clearTimeout(hardStop); endLoader(); return; }
    requestAnimationFrame(tickLoader);
  }

  function endLoader() {
    setTimeout(function () {
      loader.classList.add('is-done');
      document.body.classList.remove('is-locked');
      startHero();
      setTimeout(function () { loader.remove(); }, 1800);
    }, REDUCED ? 60 : 520);
  }

  document.body.classList.add('is-locked');
  requestAnimationFrame(tickLoader);

  /* ------------------------------------------------------------------
     3. Split text — characters for display type, words for headings
     ------------------------------------------------------------------ */
  $$('[data-split]').forEach(function (el) {
    var text = el.textContent.trim();
    el.textContent = '';
    text.split('').forEach(function (ch, i) {
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch;
      s.style.transitionDelay = (i * 0.055) + 's';
      el.appendChild(s);
    });
  });

  $$('[data-split-words]').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach(function (w, i) {
      var wrap = document.createElement('span');
      wrap.className = 'wd';
      var inner = document.createElement('i');
      inner.textContent = w;
      inner.style.transitionDelay = (i * 0.045) + 's';
      wrap.appendChild(inner);
      el.appendChild(wrap);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });
  });

  function playHeroTitle() {
    $$('.hero__title .ch').forEach(function (c, i) {
      setTimeout(function () {
        c.style.transition = 'transform 1s cubic-bezier(.22,.61,.36,1), opacity .7s';
        c.style.transform = 'none';
        c.style.opacity = '1';
      }, 90 + i * 70);
    });
  }

  /* ------------------------------------------------------------------
     4. Scroll reveals
     ------------------------------------------------------------------ */
  var revealIO = 'IntersectionObserver' in window
    ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' })
    : null;

  $$('.reveal-up, [data-split-words]').forEach(function (el) {
    if (revealIO) revealIO.observe(el); else el.classList.add('is-in');
  });

  // Footer wordmark reveals its own characters.
  var footMark = $('.foot__mark');
  if (footMark && revealIO) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.ch', footMark).forEach(function (c, i) {
          setTimeout(function () { c.style.transform = 'none'; c.style.opacity = '1'; }, i * 70);
        });
        o.disconnect();
      });
    }, { threshold: 0.4 }).observe(footMark);
  }

  /* ------------------------------------------------------------------
     5. Counters
     ------------------------------------------------------------------ */
  function runCount(el) {
    var end = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (el.hasAttribute('data-plain')) return;
    var t0 = null, dur = 1500;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var v = end * eased;
      el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var statsEl = $('#stats');
  if (statsEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('[data-count]', statsEl).forEach(runCount);
        o.disconnect();
      });
    }, { threshold: 0.4 }).observe(statsEl);
  }

  var barsEl = $('#bars');
  if (barsEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var max = 54;
        $$('li', barsEl).forEach(function (li, i) {
          var v = parseInt(li.getAttribute('data-v'), 10);
          setTimeout(function () {
            li.querySelector('i').style.setProperty('--w', (v / max * 100) + '%');
          }, i * 90);
        });
        o.disconnect();
      });
    }, { threshold: 0.4 }).observe(barsEl);
  }

  /* ------------------------------------------------------------------
     6. Hero slideshow
     ------------------------------------------------------------------ */
  var dotsWrap = $('#heroDots');
  var slideIx = 0, slideTimer = null;

  heroSlides.forEach(function (_, i) {
    var b = document.createElement('button');
    b.setAttribute('aria-label', 'Show photo ' + (i + 1));
    if (i === 0) b.className = 'is-on';
    b.addEventListener('click', function () { goSlide(i); });
    dotsWrap.appendChild(b);
  });

  function goSlide(i) {
    slideIx = (i + heroSlides.length) % heroSlides.length;
    heroSlides.forEach(function (s, n) { s.classList.toggle('is-active', n === slideIx); });
    $$('button', dotsWrap).forEach(function (d, n) {
      d.classList.remove('is-on');
      if (n === slideIx) { void d.offsetWidth; d.classList.add('is-on'); }
    });
    clearTimeout(slideTimer);
    if (!REDUCED) slideTimer = setTimeout(function () { goSlide(slideIx + 1); }, 6000);
  }

  function startHero() {
    playHeroTitle();
    $$('.hero .reveal-up').forEach(function (el) { el.classList.add('is-in'); });
    if (!REDUCED) slideTimer = setTimeout(function () { goSlide(1); }, 6000);
  }

  /* ------------------------------------------------------------------
     7. Nav — stuck state, hide on scroll down, mobile sheet
     ------------------------------------------------------------------ */
  var nav = $('#nav'), lastY = 0, sheetOpen = false;
  var progress = $('#scrollProgress');

  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle('is-stuck', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !sheetOpen);
    lastY = y;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('#burger'), sheet = $('#sheet');
  function toggleSheet(force) {
    sheetOpen = typeof force === 'boolean' ? force : !sheetOpen;
    sheet.classList.toggle('is-on', sheetOpen);
    burger.classList.toggle('is-on', sheetOpen);
    burger.setAttribute('aria-expanded', String(sheetOpen));
    sheet.setAttribute('aria-hidden', String(!sheetOpen));
    document.body.classList.toggle('is-locked', sheetOpen);
  }
  burger.addEventListener('click', function () { toggleSheet(); });
  $$('#sheet a').forEach(function (a) { a.addEventListener('click', function () { toggleSheet(false); }); });

  /* ------------------------------------------------------------------
     8. Parallax (transform-only, rAF batched)
     ------------------------------------------------------------------ */
  var pxEls = $$('[data-parallax]');
  var ticking = false;

  function parallax() {
    var vh = window.innerHeight;
    pxEls.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var amt = parseFloat(el.getAttribute('data-parallax'));
      var mid = (r.top + r.height / 2 - vh / 2) / vh;   // -1 .. 1
      el.style.transform = 'translate3d(0,' + (mid * amt).toFixed(2) + 'px,0)';
    });
    ticking = false;
  }
  if (!REDUCED && pxEls.length) {
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(parallax); }
    }, { passive: true });
    parallax();
  }

  /* ------------------------------------------------------------------
     9. Craft — sticky scroll sequence
     ------------------------------------------------------------------ */
  var craft = $('#craft');
  if (craft && !REDUCED) {
    var cImgs  = $$('.craft__img', craft);
    var cSteps = $$('.craft__step', craft);
    var cNum   = $('#craftNum');
    var cProg  = $('#craftProg');
    var cur = -1;

    function craftScroll() {
      var r = craft.getBoundingClientRect();
      var total = craft.offsetHeight - window.innerHeight;
      if (total <= 0) return;
      var p = Math.min(1, Math.max(0, -r.top / total));
      cProg.style.width = (p * 100) + '%';
      var ix = Math.min(cImgs.length - 1, Math.floor(p * cImgs.length));
      if (ix === cur) return;
      cur = ix;
      cImgs.forEach(function (el, n) { el.classList.toggle('is-on', n === ix); });
      cSteps.forEach(function (el, n) { el.classList.toggle('is-on', n === ix); });
      cNum.textContent = '0' + (ix + 1);
    }
    window.addEventListener('scroll', craftScroll, { passive: true });
    craftScroll();
  }

  /* ------------------------------------------------------------------
     10. Menu tabs
     ------------------------------------------------------------------ */
  var tabs = $('#menuTabs'), ink = $('#menuInk');
  if (tabs) {
    var tabBtns = $$('button', tabs);
    function moveInk(btn) {
      ink.style.left = btn.offsetLeft + 'px';
      ink.style.width = btn.offsetWidth + 'px';
    }
    function selectTab(btn, focus) {
      tabBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
        // Roving tabindex: one stop for the whole tablist, arrows move within it.
        b.tabIndex = on ? 0 : -1;
      });
      moveInk(btn);
      var key = btn.getAttribute('data-tab');
      $$('.menu__panel').forEach(function (p) {
        p.classList.toggle('is-on', p.getAttribute('data-panel') === key);
      });
      $$('.menu__panel.is-on img[data-src]').forEach(loadImg);
      if (focus) btn.focus();
    }
    tabBtns.forEach(function (btn, i) {
      btn.addEventListener('click', function () { selectTab(btn); });
      btn.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); selectTab(tabBtns[(i + d + tabBtns.length) % tabBtns.length], true); }
        if (e.key === 'Home') { e.preventDefault(); selectTab(tabBtns[0], true); }
        if (e.key === 'End') { e.preventDefault(); selectTab(tabBtns[tabBtns.length - 1], true); }
      });
    });
    var setInk = function () { moveInk($('button.is-on', tabs)); };
    setInk();
    window.addEventListener('resize', setInk);
    window.addEventListener('load', setInk);
  }

  /* ------------------------------------------------------------------
     11. Gallery strips — auto-drift, drag, wheel
     ------------------------------------------------------------------ */
  $$('.strip').forEach(function (strip) {
    var track = $('.strip__track', strip);
    var dir = parseFloat(strip.getAttribute('data-dir')) || 1;

    // Duplicate the children so the drift can loop seamlessly. The copies are
    // decorative: keep them out of the tab order and the accessibility tree.
    var originals = Array.prototype.slice.call(track.children);
    originals.forEach(function (node) {
      var clone = node.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.removeAttribute('role');
      clone.removeAttribute('aria-label');
      clone.tabIndex = -1;
      track.appendChild(clone);
    });

    var half = 0, x = 0, drag = false, startX = 0, startPos = 0, moved = 0, raf = null, visible = true;
    function measure() { half = track.scrollWidth / 2; }
    window.addEventListener('load', measure);
    window.addEventListener('resize', measure);
    measure();

    if (dir < 0) x = -half / 2;

    function wrap() {
      if (half <= 0) return;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
    }

    function frame() {
      raf = null;
      if (!visible) return;                       // don't burn frames off-screen
      if (!drag && !REDUCED) x -= 0.32 * dir;
      wrap();
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
      raf = requestAnimationFrame(frame);
    }
    function play() { if (raf === null && visible) raf = requestAnimationFrame(frame); }
    if (REDUCED) { wrap(); track.style.transform = 'translate3d(' + x + 'px,0,0)'; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) play(); else if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      }, { rootMargin: '120px 0px' }).observe(strip);
    } else play();
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } } else play();
    });

    strip.addEventListener('pointerdown', function (e) {
      drag = true; moved = 0; startX = e.clientX; startPos = x;
      strip.classList.add('is-drag');
      strip.setPointerCapture(e.pointerId);
      play();
    });
    strip.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      x = startPos + dx;
      wrap();
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      strip.addEventListener(ev, function () { drag = false; strip.classList.remove('is-drag'); });
    });
    // A drag ends with a click on whatever frame is under the pointer. Swallow it,
    // otherwise every scrub through the strip pops the lightbox open.
    strip.addEventListener('click', function (e) {
      if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; }
    }, true);

    // Lazy-load clones too.
    $$('img[data-src]', track).forEach(function (img) {
      if (imgIO) imgIO.observe(img); else loadImg(img);
    });
    $$('img[data-src]', track).forEach(function (img) {
      var key = img.getAttribute('data-src');
      if (LQIP[key] && img.parentElement) {
        img.parentElement.style.backgroundImage = 'url(' + LQIP[key] + ')';
      }
    });
  });

  /* ------------------------------------------------------------------
     12. Lightbox
     ------------------------------------------------------------------ */
  var lbox   = $('#lbox');
  var lboxImg = $('#lboxImg');
  var lboxCount = $('#lboxCount');
  var shots = [];
  var lix = 0;
  var lastFocused = null;

  function collectShots() {
    var seen = {}; shots = [];
    $$('.shot').forEach(function (s) {
      var k = s.getAttribute('data-img');
      if (k && !seen[k]) { seen[k] = 1; shots.push({ key: k, alt: $('img', s) ? $('img', s).alt : '' }); }
    });
  }
  collectShots();

  function openLbox(key) {
    lix = shots.findIndex(function (s) { return s.key === key; });
    if (lix < 0) lix = 0;
    paintLbox();
    lastFocused = document.activeElement;
    lbox.classList.add('is-on');
    lbox.setAttribute('aria-hidden', 'false');
    lbox.setAttribute('aria-modal', 'true');
    document.body.classList.add('is-locked');
    $('#lboxClose').focus();
  }
  function paintLbox() {
    var s = shots[lix];
    lboxImg.src = srcOf(s.key);
    lboxImg.alt = s.alt;
    lboxCount.textContent = String(lix + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0');
  }
  function closeLbox() {
    lbox.classList.remove('is-on');
    lbox.setAttribute('aria-hidden', 'true');
    lbox.removeAttribute('aria-modal');
    document.body.classList.remove('is-locked');
    if (lastFocused && lastFocused.focus) lastFocused.focus();
    lastFocused = null;
  }
  function stepLbox(d) { lix = (lix + d + shots.length) % shots.length; paintLbox(); }

  document.addEventListener('click', function (e) {
    var shot = e.target.closest ? e.target.closest('.shot') : null;
    if (shot) { openLbox(shot.getAttribute('data-img')); }
  });
  // Frames are role="button", so they must answer Enter and Space too.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var shot = e.target.closest ? e.target.closest('.shot') : null;
    if (!shot || shot.getAttribute('aria-hidden') === 'true') return;
    e.preventDefault();
    openLbox(shot.getAttribute('data-img'));
  });
  $('#lboxClose').addEventListener('click', closeLbox);
  $('#lboxPrev').addEventListener('click', function () { stepLbox(-1); });
  $('#lboxNext').addEventListener('click', function () { stepLbox(1); });
  lbox.addEventListener('click', function (e) { if (e.target === lbox) closeLbox(); });
  document.addEventListener('keydown', function (e) {
    if (!lbox.classList.contains('is-on')) {
      if (e.key === 'Escape' && sheetOpen) toggleSheet(false);
      return;
    }
    if (e.key === 'Escape') { closeLbox(); return; }
    if (e.key === 'ArrowLeft') { stepLbox(-1); return; }
    if (e.key === 'ArrowRight') { stepLbox(1); return; }
    if (e.key === 'Tab') {
      // Keep focus inside the dialog while it is open.
      var f = $$('button', lbox);
      var i = f.indexOf(document.activeElement);
      var next = e.shiftKey ? i - 1 : i + 1;
      if (next < 0) next = f.length - 1;
      if (next >= f.length) next = 0;
      e.preventDefault();
      f[next].focus();
    }
  });

  /* ------------------------------------------------------------------
     13. Opening hours — live status in Europe/Warsaw
     ------------------------------------------------------------------ */
  // day index 0=Sunday … 6=Saturday, matching Date#getDay
  var HOURS = { 0: [10, 20], 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [9, 20] };
  var DAYS  = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function warsawNow() {
    // Read the wall clock in Warsaw regardless of the visitor's timezone.
    try {
      var f = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Warsaw', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false
      });
      var parts = {};
      f.formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: map[parts.weekday], h: parseInt(parts.hour, 10), m: parseInt(parts.minute, 10) };
    } catch (err) {
      var d = new Date();
      return { day: d.getDay(), h: d.getHours(), m: d.getMinutes() };
    }
  }

  function fmt(h) { return String(h).padStart(2, '0') + ':00'; }

  function paintStatus() {
    var now = warsawNow();
    var today = HOURS[now.day];
    var mins = now.h * 60 + now.m;
    var open = mins >= today[0] * 60 && mins < today[1] * 60;
    var label;

    if (open) {
      var left = today[1] * 60 - mins;
      label = left <= 60 ? 'Closing in ' + left + ' min' : 'Open until ' + fmt(today[1]);
    } else if (mins < today[0] * 60) {
      label = 'Opens ' + fmt(today[0]);
    } else {
      var nx = (now.day + 1) % 7;
      label = 'Opens ' + DAYS[nx].slice(0, 3) + ' ' + fmt(HOURS[nx][0]);
    }

    [['#statusPill', '#statusText'], ['#statusPill2', '#statusText2']].forEach(function (pair) {
      var pill = $(pair[0]), txt = $(pair[1]);
      if (!pill) return;
      pill.classList.toggle('is-open', open);
      pill.classList.toggle('is-shut', !open);
      txt.textContent = (open ? 'Open now · ' : 'Closed · ') + label;
    });

    $$('.hours__row').forEach(function (r) {
      r.classList.toggle('is-today', parseInt(r.getAttribute('data-day'), 10) === now.day);
    });
  }
  paintStatus();
  setInterval(paintStatus, 30000);

  /* ------------------------------------------------------------------
     14. Custom cursor + magnetic buttons
     ------------------------------------------------------------------ */
  var fine = window.matchMedia('(pointer:fine)').matches;
  if (fine && !REDUCED) {
    var cur = $('#cursor');
    var dot = $('.cursor__dot', cur), ring = $('.cursor__ring', cur), lab = $('.cursor__label', cur);
    var mx = 0, my = 0, rx = 0, ry = 0;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      document.body.classList.add('has-cursor');
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
    });

    (function ringLoop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      lab.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      requestAnimationFrame(ringLoop);
    })();

    $$('[data-cursor], .shot, a, button').forEach(function (el) {
      var text = el.getAttribute('data-cursor') || (el.classList.contains('shot') ? 'view' : '');
      el.addEventListener('mouseenter', function () {
        document.body.classList.add('cursor-on');
        lab.textContent = text;
      });
      el.addEventListener('mouseleave', function () {
        document.body.classList.remove('cursor-on');
        lab.textContent = '';
      });
    });

    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.28;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.4;
        el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  /* ------------------------------------------------------------------
     15. Misc
     ------------------------------------------------------------------ */
  $('#yr').textContent = new Date().getFullYear();

  // Smooth in-page jumps that respect the fixed header.
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = t.getBoundingClientRect().top + window.scrollY - 70;
      window.scrollTo({ top: top, behavior: REDUCED ? 'auto' : 'smooth' });
    });
  });
})();
