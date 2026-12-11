/*!
 * SELOM NETWORK — Cyber Aurora & Holographic Pine Christmas Navigation Portal
 * Zero-dependency 60fps vanilla JS controller
 */
(function () {
  'use strict';

  var DEFAULT_REDIRECT_URL = 'https://shop.selom.xyz';
  var DEFAULT_REDIRECT_SECONDS = 15;
  var DEFAULT_RING_CIRCUMFERENCE = 326.73;
  var DEFAULT_NAV_URL = 'https://navigate.selom.xyz';
  var FX_STORAGE_KEY = 'selom_cyber_xmas_fx';

  var toastTimer = null;

  function setElementLabel(el, selector, text) {
    if (!el) return;
    if (selector) {
      var explicit = el.querySelector(selector);
      if (explicit) {
        explicit.textContent = text;
        return;
      }
    }
    var spans = el.querySelectorAll('span:not(.live-dot):not(.fx-icon):not(.toast-icon)');
    if (spans.length > 0) {
      spans[spans.length - 1].textContent = text;
      return;
    }
    if (el.querySelector('svg')) {
      for (var i = el.childNodes.length - 1; i >= 0; i--) {
        if (el.childNodes[i].nodeType === 3 && el.childNodes[i].nodeValue.trim() !== '') {
          el.childNodes[i].nodeValue = ' ' + text;
          return;
        }
      }
      el.appendChild(document.createTextNode(' ' + text));
      return;
    }
    el.textContent = text;
  }

  function getQueryParam(name) {
    var search = window.location.search || '';
    if (!search) return null;
    if (typeof window.URLSearchParams === 'function') {
      return new window.URLSearchParams(search).get(name);
    }
    var escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var match = new RegExp('[?&]' + escaped + '=([^&#]*)').exec(search);
    return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : null;
  }

  function showToast(message) {
    var toast = document.getElementById('xmas-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'xmas-toast';
      toast.className = 'cyber-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }

    setElementLabel(toast, '[data-toast-text]', message);
    toast.classList.add('is-visible');

    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('is-visible');
      toastTimer = null;
    }, 2800);
  }

  // 1. Sticky Cyber Header (#xmas-header)
  function initStickyHeader() {
    var header = document.getElementById('xmas-header');
    if (!header) return;

    function onScroll() {
      var scrollY = window.scrollY || window.pageYOffset || 0;
      header.classList.toggle('is-scrolled', scrollY > 24);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 2. Holographic Auto-Redirect Controller (.redirect-hud)
  function initAutoRedirect() {
    var hud = document.querySelector('.redirect-hud');
    var countdownEl = document.getElementById('redirect-countdown');
    var barEl = document.getElementById('redirect-bar');
    var ringEl = document.getElementById('redirect-ring-progress');
    var progressEl = barEl && typeof barEl.closest === 'function'
      ? barEl.closest('.redirect-progress')
      : document.querySelector('.redirect-progress');
    var statusEl = document.getElementById('redirect-status');
    var toggleBtn = document.getElementById('redirect-toggle');
    var nowBtn = document.getElementById('redirect-now-btn');

    if (!hud && !countdownEl && !barEl && !ringEl && !toggleBtn) return;

    var redirectUrl = (hud && hud.getAttribute('data-redirect-url')) || DEFAULT_REDIRECT_URL;
    var parsedSeconds = hud ? parseFloat(hud.getAttribute('data-redirect-seconds')) : NaN;
    var totalSeconds = (!isNaN(parsedSeconds) && parsedSeconds > 0) ? parsedSeconds : DEFAULT_REDIRECT_SECONDS;
    var totalMs = totalSeconds * 1000;

    var parsedCirc = ringEl ? parseFloat(ringEl.getAttribute('stroke-dasharray')) : NaN;
    var circumference = (!isNaN(parsedCirc) && parsedCirc > 0) ? parsedCirc : DEFAULT_RING_CIRCUMFERENCE;

    var previewParam = getQueryParam('preview');
    var noRedirectParam = getQueryParam('noredirect');
    var isPreviewMode = previewParam === '1' || previewParam === 'true';
    var isNoRedirectMode = noRedirectParam === '1' || noRedirectParam === 'true';
    var suppressAutoLeave = isPreviewMode || isNoRedirectMode;

    var remainingMs = totalMs;
    var lastRenderedSec = null;
    var isPaused = suppressAutoLeave;
    var hasRedirected = false;
    var lastTimestamp = Date.now();
    var rafId = null;
    var fallbackTimerId = null;

    if (progressEl) {
      progressEl.setAttribute('aria-valuemax', String(totalSeconds));
    }

    function renderProgress() {
      var clampedMs = Math.max(0, Math.min(totalMs, remainingMs));
      var ratio = totalMs > 0 ? clampedMs / totalMs : 0;
      var secondsLeft = Math.max(0, Math.ceil(clampedMs / 1000));

      if (secondsLeft !== lastRenderedSec) {
        lastRenderedSec = secondsLeft;
        if (countdownEl) {
          countdownEl.textContent = String(secondsLeft);
        }
        if (progressEl) {
          progressEl.setAttribute('aria-valuenow', String(secondsLeft));
        }
      }

      if (barEl) {
        barEl.style.width = (ratio * 100).toFixed(2) + '%';
      }

      if (ringEl) {
        var offset = circumference * (1 - ratio);
        var offsetStr = offset.toFixed(2);
        ringEl.style.strokeDashoffset = offsetStr;
        ringEl.setAttribute('stroke-dashoffset', offsetStr);
      }
    }

    function renderState(customStatus) {
      if (hud) {
        hud.classList.toggle('is-paused', isPaused);
      }

      if (statusEl) {
        var statusText = customStatus;
        if (!statusText) {
          if (hasRedirected) {
            statusText = '正在跃迁至官方主站...';
          } else if (isPaused) {
            statusText = isPreviewMode ? '预览模式 · 已暂停自动跳转' : '已暂停自动跳转';
          } else {
            statusText = '自动跃迁倒计时';
          }
        }
        setElementLabel(statusEl, '[data-status-text]', statusText);
      }

      if (toggleBtn) {
        toggleBtn.classList.toggle('is-paused', isPaused);
        toggleBtn.setAttribute('aria-pressed', isPaused ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', isPaused ? '恢复自动跳转' : '暂停自动跳转');
        setElementLabel(toggleBtn, '[data-toggle-label]', isPaused ? '恢复跳转' : '暂停跳转');
      }
    }

    function stopLoops() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fallbackTimerId !== null) {
        window.clearInterval(fallbackTimerId);
        fallbackTimerId = null;
      }
    }

    function advance() {
      var now = Date.now();
      var delta = Math.max(0, now - lastTimestamp);
      lastTimestamp = now;

      if (isPaused || hasRedirected) return;

      remainingMs = Math.max(0, remainingMs - delta);
      renderProgress();

      if (remainingMs <= 0) {
        stopLoops();
        if (suppressAutoLeave) {
          isPaused = true;
          renderState('预览模式 · 倒计时结束（未自动跳转）');
          return;
        }
        hasRedirected = true;
        renderState('正在跃迁至官方主站...');
        window.location.replace(redirectUrl);
      }
    }

    function onFrame() {
      if (isPaused || hasRedirected) {
        rafId = null;
        return;
      }
      advance();
      if (!isPaused && !hasRedirected) {
        rafId = window.requestAnimationFrame(onFrame);
      } else {
        rafId = null;
      }
    }

    function startLoops() {
      if (hasRedirected || isPaused) return;
      lastTimestamp = Date.now();
      if (rafId === null) {
        rafId = window.requestAnimationFrame(onFrame);
      }
      if (fallbackTimerId === null) {
        fallbackTimerId = window.setInterval(advance, 200);
      }
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        if (hasRedirected) return;

        if (remainingMs <= 0) {
          remainingMs = totalMs;
          lastRenderedSec = null;
          renderProgress();
        }

        isPaused = !isPaused;
        lastTimestamp = Date.now();

        if (isPaused) {
          stopLoops();
          renderState('已暂停自动跳转');
        } else {
          renderState('自动跃迁倒计时');
          startLoops();
        }
      });
    }

    if (nowBtn) {
      nowBtn.addEventListener('click', function () {
        isPaused = true;
        stopLoops();
      });
    }

    renderProgress();
    renderState();
    if (!isPaused) {
      startLoops();
    }
  }

  // 3. Cyber-Constellation Crystal Snowfall Canvas (#xmas-cyber-canvas & #xmas-fx-toggle)
  function initCyberSnowCanvas() {
    var canvas = document.getElementById('xmas-cyber-canvas');
    var toggleBtn = document.getElementById('xmas-fx-toggle');
    var garlands = document.querySelectorAll('.cyber-garland');
    var rootEl = document.documentElement;

    var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var prefersReduced = !!(motionQuery && motionQuery.matches);

    var saved = null;
    try {
      saved = window.localStorage.getItem(FX_STORAGE_KEY);
    } catch (e) {
      saved = null;
    }

    var fxEnabled = saved === 'on' ? true : (!prefersReduced && saved !== 'off');
    var ctx = (canvas && canvas.getContext) ? canvas.getContext('2d') : null;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var crystals = [];
    var sparks = [];
    var rafId = null;
    var resizeTimer = null;
    var windTarget = 0;
    var windCurrent = 0;
    var pointer = { x: -9999, y: -9999, active: false };

    var CRYSTAL_COLORS = [
      { rgb: '244, 251, 255', weight: 0.65 }, // Frost white #f4fbff
      { rgb: '56, 189, 248', weight: 0.90 },  // Cyber cyan #38bdf8
      { rgb: '255, 209, 102', weight: 1.00 }  // Champagne gold #ffd166
    ];

    var SPARK_COLORS = [
      '56, 189, 248', // Cyber cyan
      '16, 245, 184'  // Neon emerald
    ];

    function pickCrystalColor() {
      var roll = Math.random();
      for (var i = 0; i < CRYSTAL_COLORS.length; i++) {
        if (roll <= CRYSTAL_COLORS[i].weight) return CRYSTAL_COLORS[i].rgb;
      }
      return CRYSTAL_COLORS[0].rgb;
    }

    function syncUi() {
      rootEl.classList.toggle('fx-off', !fxEnabled);
      rootEl.setAttribute('data-fx', fxEnabled ? 'on' : 'off');

      for (var i = 0; i < garlands.length; i++) {
        garlands[i].classList.toggle('is-paused', !fxEnabled);
      }

      if (toggleBtn) {
        toggleBtn.classList.toggle('is-off', !fxEnabled);
        toggleBtn.setAttribute('aria-pressed', fxEnabled ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', fxEnabled ? '关闭雪花与氛围特效' : '开启雪花与氛围特效');
        setElementLabel(toggleBtn, '[data-fx-label]', fxEnabled ? '雪花特效 · 开' : '雪花特效 · 关');
      }
    }

    function createCrystal(startTop) {
      var depth = Math.random();
      var radius = 2.6 + depth * 4.2;
      return {
        x: Math.random() * width,
        y: startTop ? -radius * 2 - Math.random() * 28 : Math.random() * height,
        r: radius,
        depth: depth,
        speedY: 0.34 + depth * 0.78,
        driftFreq: 0.007 + Math.random() * 0.011,
        driftAmp: 0.22 + depth * 0.45,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.016,
        alpha: 0.24 + depth * 0.46,
        rgb: pickCrystalColor(),
        detailed: radius > 4.6
      };
    }

    function createSpark() {
      var angle = Math.random() * Math.PI * 2;
      var speed = 0.14 + Math.random() * 0.30;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 1.0 + Math.random() * 1.4,
        alpha: 0.25 + Math.random() * 0.40,
        pulsePhase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.02 + Math.random() * 0.03,
        rgb: SPARK_COLORS[Math.random() < 0.58 ? 0 : 1]
      };
    }

    function drawCrystal(c) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);

      ctx.strokeStyle = 'rgba(' + c.rgb + ', ' + c.alpha.toFixed(2) + ')';
      ctx.lineWidth = c.detailed ? 1.05 : 0.85;
      ctx.lineCap = 'round';

      var r = c.r;
      var branchStart = r * 0.56;
      var branchLen = r * 0.32;

      ctx.beginPath();
      for (var s = 0; s < 6; s++) {
        var theta = (s * Math.PI) / 3;
        var cosT = Math.cos(theta);
        var sinT = Math.sin(theta);

        ctx.moveTo(0, 0);
        ctx.lineTo(cosT * r, sinT * r);

        if (c.detailed) {
          var bx = cosT * branchStart;
          var by = sinT * branchStart;
          var a1 = theta + 0.58;
          var a2 = theta - 0.58;
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a1) * branchLen, by + Math.sin(a1) * branchLen);
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a2) * branchLen, by + Math.sin(a2) * branchLen);
        }
      }
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + c.rgb + ', ' + Math.min(0.95, c.alpha + 0.22).toFixed(2) + ')';
      ctx.fill();

      ctx.restore();
    }

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth || document.documentElement.clientWidth || 1024;
      height = window.innerHeight || document.documentElement.clientHeight || 768;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var isMobile = width < 768;
      var targetCrystals = isMobile ? 22 : 38;
      var targetSparks = isMobile ? 20 : 36;

      if (crystals.length === 0) {
        for (var i = 0; i < targetCrystals; i++) crystals.push(createCrystal(false));
      } else if (crystals.length > targetCrystals) {
        crystals.length = targetCrystals;
      } else {
        while (crystals.length < targetCrystals) crystals.push(createCrystal(false));
      }

      if (sparks.length === 0) {
        for (var j = 0; j < targetSparks; j++) sparks.push(createSpark());
      } else if (sparks.length > targetSparks) {
        sparks.length = targetSparks;
      } else {
        while (sparks.length < targetSparks) sparks.push(createSpark());
      }
    }

    function scheduleResize() {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(function () {
        resizeTimer = null;
        resize();
      }, 120);
    }

    function step() {
      if (!ctx || !fxEnabled || document.hidden) {
        rafId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      windCurrent += (windTarget - windCurrent) * 0.03;

      var linkDist = width < 768 ? 88 : 118;
      var linkDistSq = linkDist * linkDist;
      var cursorDist = 140;
      var cursorDistSq = cursorDist * cursorDist;

      // Update sparks
      for (var i = 0; i < sparks.length; i++) {
        var sp = sparks[i];
        sp.x += sp.vx + windCurrent * 0.12;
        sp.y += sp.vy;
        sp.pulsePhase += sp.pulseSpeed;

        if (sp.x < -12) sp.x = width + 12;
        else if (sp.x > width + 12) sp.x = -12;
        if (sp.y < -12) sp.y = height + 12;
        else if (sp.y > height + 12) sp.y = -12;
      }

      // Subtle constellation hairlines between nearby sparks
      ctx.lineWidth = 0.75;
      for (var a = 0; a < sparks.length; a++) {
        var sa = sparks[a];
        for (var b = a + 1; b < sparks.length; b++) {
          var sb = sparks[b];
          var dx = sa.x - sb.x;
          var dy = sa.y - sb.y;
          var distSq = dx * dx + dy * dy;
          if (distSq < linkDistSq) {
            var lineAlpha = 0.12 * (1 - Math.sqrt(distSq) / linkDist);
            ctx.strokeStyle = 'rgba(56, 189, 248, ' + lineAlpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(sa.x, sa.y);
            ctx.lineTo(sb.x, sb.y);
            ctx.stroke();
          }
        }

        if (pointer.active) {
          var pdx = sa.x - pointer.x;
          var pdy = sa.y - pointer.y;
          var pDistSq = pdx * pdx + pdy * pdy;
          if (pDistSq < cursorDistSq) {
            var pAlpha = 0.14 * (1 - Math.sqrt(pDistSq) / cursorDist);
            ctx.strokeStyle = 'rgba(16, 245, 184, ' + pAlpha.toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(sa.x, sa.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // Draw spark nodes
      for (var k = 0; k < sparks.length; k++) {
        var node = sparks[k];
        var glowAlpha = node.alpha * (0.72 + 0.28 * Math.sin(node.pulsePhase));
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + node.rgb + ', ' + glowAlpha.toFixed(2) + ')';
        ctx.fill();
      }

      // Update & draw rotating geometric crystal snowflakes
      for (var cIdx = 0; cIdx < crystals.length; cIdx++) {
        var c = crystals[cIdx];
        c.phase += c.driftFreq;
        c.angle += c.rotSpeed;
        c.y += c.speedY;
        c.x += Math.sin(c.phase) * c.driftAmp + windCurrent * (0.45 + c.depth * 0.65);

        if (c.y > height + c.r * 2 + 10) {
          crystals[cIdx] = createCrystal(true);
        } else if (c.x > width + 16) {
          c.x = -16;
        } else if (c.x < -16) {
          c.x = width + 16;
        }

        drawCrystal(c);
      }

      rafId = window.requestAnimationFrame(step);
    }

    function startCanvas() {
      if (!ctx || !fxEnabled || document.hidden || rafId !== null) return;
      rafId = window.requestAnimationFrame(step);
    }

    function stopCanvas(clearFrame) {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (clearFrame && ctx) {
        ctx.clearRect(0, 0, width, height);
      }
    }

    if (canvas && ctx) {
      window.addEventListener('resize', scheduleResize, { passive: true });
      window.addEventListener('orientationchange', scheduleResize, { passive: true });

      window.addEventListener('pointermove', function (e) {
        if (!width || e.pointerType === 'touch') return;
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
        windTarget = ((e.clientX / width) - 0.5) * 0.52;
      }, { passive: true });

      window.addEventListener('pointerleave', function () {
        pointer.active = false;
        windTarget = 0;
      }, { passive: true });

      window.addEventListener('blur', function () {
        pointer.active = false;
        windTarget = 0;
      }, { passive: true });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
          stopCanvas(false);
        } else if (fxEnabled) {
          startCanvas();
        }
      });
    }

    if (motionQuery && typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', function (e) {
        var currentSaved = null;
        try {
          currentSaved = window.localStorage.getItem(FX_STORAGE_KEY);
        } catch (err) {
          currentSaved = null;
        }
        if (currentSaved === null) {
          fxEnabled = !e.matches;
          syncUi();
          if (fxEnabled) startCanvas();
          else stopCanvas(true);
        }
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        fxEnabled = !fxEnabled;
        try {
          window.localStorage.setItem(FX_STORAGE_KEY, fxEnabled ? 'on' : 'off');
        } catch (e) {}
        syncUi();
        if (fxEnabled) startCanvas();
        else stopCanvas(true);
      });
    }

    resize();
    syncUi();
    if (fxEnabled) {
      startCanvas();
    }
  }

  // 4. Interactive Card Hover Spotlight ([data-spotlight="true"])
  function initCardSpotlights() {
    var cards = document.querySelectorAll('[data-spotlight="true"]');
    if (!cards.length) return;

    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.addEventListener('pointermove', function (e) {
          if (e.pointerType === 'touch') return;
          var rect = card.getBoundingClientRect();
          card.style.setProperty('--mx', (e.clientX - rect.left).toFixed(1) + 'px');
          card.style.setProperty('--my', (e.clientY - rect.top).toFixed(1) + 'px');
        }, { passive: true });
      })(cards[i]);
    }
  }

  // 5. One-Click Copy Permanent URL (#copy-nav-btn)
  function initCopyPermanentUrl() {
    var copyBtn = document.getElementById('copy-nav-btn');
    if (!copyBtn) return;

    var copyResetTimer = null;
    var defaultLabel = (copyBtn.textContent || '复制地址').trim();

    function getTargetUrl() {
      if (window.location.hostname === 'navigate.selom.xyz' && window.location.origin) {
        return window.location.origin;
      }
      return copyBtn.getAttribute('data-copy-text') || DEFAULT_NAV_URL;
    }

    function formatDisplayHost(url) {
      return url.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    }

    function fallbackCopyText(text) {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);

      var ok = false;
      try {
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, text.length);
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      document.body.removeChild(textarea);
      return ok;
    }

    function onCopySuccess(url) {
      copyBtn.classList.add('is-copied');
      setElementLabel(copyBtn, '[data-copy-label]', '已复制 ✓');
      if (copyResetTimer !== null) {
        window.clearTimeout(copyResetTimer);
      }
      copyResetTimer = window.setTimeout(function () {
        copyBtn.classList.remove('is-copied');
        setElementLabel(copyBtn, '[data-copy-label]', defaultLabel);
        copyResetTimer = null;
      }, 1800);
      showToast('✓ 已复制永久导航地址 ' + formatDisplayHost(url));
    }

    function onCopyFailure(url) {
      showToast('请手动复制永久导航地址：' + url);
    }

    copyBtn.addEventListener('click', function () {
      var url = getTargetUrl();

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(function () {
          onCopySuccess(url);
        }).catch(function () {
          if (fallbackCopyText(url)) onCopySuccess(url);
          else onCopyFailure(url);
        });
      } else {
        if (fallbackCopyText(url)) onCopySuccess(url);
        else onCopyFailure(url);
      }
    });
  }

  // 6. Crisp Support Button (#open-crisp-btn)
  function initCrispButton() {
    var crispBtn = document.getElementById('open-crisp-btn');
    if (!crispBtn) return;

    crispBtn.addEventListener('click', function (e) {
      if (window.$crisp && typeof window.$crisp.push === 'function') {
        e.preventDefault();
        window.$crisp.push(['do', 'chat:open']);
      }
    });
  }

  // 7. Dynamic Copyright Year (#copyright-year)
  function initCopyrightYear() {
    var yearEl = document.getElementById('copyright-year');
    if (!yearEl) return;
    yearEl.textContent = String(new Date().getFullYear());
  }

  function init() {
    initStickyHeader();
    initAutoRedirect();
    initCyberSnowCanvas();
    initCardSpotlights();
    initCopyPermanentUrl();
    initCrispButton();
    initCopyrightYear();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
