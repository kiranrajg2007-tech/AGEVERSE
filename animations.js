/* ==========================================================================
   AGEVERSE — GSAP Animations, Counters, 3D Card Tilt, Loader & Toasts
   ========================================================================== */

(function (global) {
  'use strict';

  let animationsEnabled = true;

  function hasGsap() {
    return typeof global.gsap !== 'undefined';
  }

  function setEnabled(enabled) {
    animationsEnabled = Boolean(enabled);
    document.body.classList.toggle('no-animations', !animationsEnabled);
    if (!animationsEnabled) {
      document.querySelectorAll('[data-tilt]').forEach((el) => {
        el.style.transform = '';
      });
    }
  }

  /**
   * Run cinematic loading screen progress and reveal app smoothly.
   */
  function runLoader(onComplete) {
    const loader = document.getElementById('loader');
    const fill = document.getElementById('loaderBarFill');
    const status = document.getElementById('loaderStatus');

    if (!loader) {
      if (onComplete) onComplete();
      return;
    }

    const stages = [
      { pct: 28, text: 'Calibrating leap-year engine…' },
      { pct: 58, text: 'Initializing 3D starfield…' },
      { pct: 86, text: 'Loading saved timelines…' },
      { pct: 100, text: 'Welcome to AGEVERSE' }
    ];

    let idx = 0;
    const step = () => {
      if (idx >= stages.length) {
        setTimeout(() => {
          loader.classList.add('is-done');
          loader.setAttribute('aria-hidden', 'true');
          if (onComplete) onComplete();
        }, 220);
        return;
      }
      const s = stages[idx++];
      if (fill) fill.style.width = s.pct + '%';
      if (status) status.textContent = s.text;
      setTimeout(step, animationsEnabled ? 180 : 40);
    };
    step();
  }

  /**
   * Animate switching to a view with GSAP stagger (or CSS fade fallback).
   */
  function animateViewEnter(viewEl) {
    if (!viewEl) return;
    if (!animationsEnabled) {
      viewEl.style.opacity = '';
      return;
    }

    if (hasGsap()) {
      const targets = viewEl.querySelectorAll('.view__header, .card, .stat-card, .notif-banner, .rem-toolbar');
      global.gsap.killTweensOf(targets);
      global.gsap.fromTo(
        targets,
        { opacity: 0, y: 18, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.52,
          ease: 'power3.out',
          stagger: 0.045,
          clearProps: 'transform,opacity'
        }
      );
    } else {
      viewEl.classList.remove('css-enter');
      void viewEl.offsetWidth;
      viewEl.classList.add('css-enter');
    }
  }

  /**
   * Smoothly count a numeric element up to targetValue.
   */
  function animateNumber(el, targetValue, duration = 0.85, formatter) {
    if (!el) return;
    const fmt = formatter || ((v) => Math.round(v).toLocaleString());
    const target = Number(targetValue);
    if (!Number.isFinite(target)) {
      el.textContent = '—';
      return;
    }

    if (!animationsEnabled) {
      el.textContent = fmt(target);
      return;
    }

    const prev = Number(el.dataset.lastNum || 0);
    el.dataset.lastNum = String(target);

    if (Math.abs(target - prev) < 1 && el.textContent !== '—' && el.textContent !== '0') {
      el.textContent = fmt(target);
      return;
    }

    if (hasGsap()) {
      const proxy = { val: prev };
      global.gsap.to(proxy, {
        val: target,
        duration,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = fmt(proxy.val);
        },
        onComplete: () => {
          el.textContent = fmt(target);
        }
      });
    } else {
      const start = performance.now();
      const ms = duration * 1000;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / ms);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmt(prev + (target - prev) * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /**
   * Bind subtle 3D perspective tilt on interactive glass cards.
   */
  function bindTiltCards() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    document.addEventListener('pointermove', (e) => {
      if (!animationsEnabled) return;
      const card = e.target.closest('[data-tilt]');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      const rotateY = relX * 6;
      const rotateX = -relY * 6;

      card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-2px)`;
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest('[data-tilt]');
      if (!card) return;
      if (!card.contains(e.relatedTarget)) {
        card.style.transform = '';
      }
    }, { passive: true });
  }

  /**
   * Animate an SVG circular progress ring (stroke-dashoffset).
   */
  function setProgressRing(circleEl, percent, radius = 56) {
    if (!circleEl) return;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.min(100, Math.max(0, Number(percent) || 0));
    const offset = circumference - (clamped / 100) * circumference;

    circleEl.style.strokeDasharray = `${circumference}`;
    circleEl.style.strokeDashoffset = `${offset}`;
  }

  /**
   * Display a sleek toast notification.
   */
  function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'status');

    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : '✦';
    const badge = document.createElement('span');
    badge.style.fontWeight = '700';
    badge.style.color =
      type === 'success' ? '#34d399' : type === 'error' ? '#fb7185' : '#38bdf8';
    badge.textContent = icon;

    const text = document.createElement('span');
    text.textContent = message;

    toast.appendChild(badge);
    toast.appendChild(text);
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 260);
    }, 3600);
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.animations = {
    setEnabled,
    runLoader,
    animateViewEnter,
    animateNumber,
    bindTiltCards,
    setProgressRing,
    showToast
  };
})(window);
