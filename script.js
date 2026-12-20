(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouchDevice =
    window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches;

  // 1. Dynamic year & smooth scroll-to-top links
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      if (window.location.hash) {
        history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    });
  });

  // 2. Dark / Light theme toggle (with smooth text & icon swap)
  const themeToggle = document.getElementById('themeToggle');
  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('zfp-theme', theme);
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#0b0b0c' : '#fafaf9');
    }
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  // 3. Fluid Mobile Menu Morph
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  function setMobileNav(open) {
    if (!mobileMenuBtn || !mobileNav) return;
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileNav.classList.toggle('is-open', open);
    mobileNav.setAttribute('aria-hidden', String(!open));
  }

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      setMobileNav(!isOpen);
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMobileNav(false));
    });
  }

  // 4. Active nav link on scroll
  const navLinks = Array.from(document.querySelectorAll('.nav-desktop .nav-link'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-30% 0px -60% 0px' }
    );
    sections.forEach((sec) => observer.observe(sec));
  }

  // 5. Scroll Reveal for Project Cards
  const revealItems = document.querySelectorAll('.reveal-up');
  if (revealItems.length && 'IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => revealObs.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  // 6. Skeleton Loader -> Smooth Image Reveal
  document.querySelectorAll('.preview-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    const markLoaded = () => frame.classList.add('is-loaded');
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    } else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', markLoaded, { once: true });
    }
  });

  // 7. Fluid 3D Tilt on Project Cards & Portrait (desktop pointer only)
  if (!prefersReducedMotion && !isTouchDevice) {
    document.querySelectorAll('[data-tilt]').forEach((el) => {
      const maxTilt = parseFloat(el.getAttribute('data-tilt')) || 4;
      let rafId = null;

      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * maxTilt * 2;
        const ry = (px - 0.5) * maxTilt * 2;

        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
          el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
          el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
        });
      });

      el.addEventListener('pointerleave', () => {
        if (rafId) cancelAnimationFrame(rafId);
        el.style.transform = '';
      });
    });
  }

  // 8. Fluid Toast Open/Close + Self-Drawing Checkmark Copy Buttons
  const toastEl = document.getElementById('toast');
  const toastText = document.getElementById('toastText');
  let toastTimer = null;

  function showToast(text) {
    if (!toastEl || !toastText) return;
    toastText.textContent = text;
    toastEl.classList.add('is-open');
    toastEl.setAttribute('aria-hidden', 'false');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-open');
      toastEl.setAttribute('aria-hidden', 'true');
    }, 2200);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    let resetTimer = null;
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const input = document.createElement('input');
        input.value = value;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }

      btn.classList.add('is-copied');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => btn.classList.remove('is-copied'), 1800);
      showToast(`Copied ${value}`);
    });
  });

  // 9. Smooth Spring Dashboard Preview Modal
  const modal = document.getElementById('previewModal');
  const modalTitle = document.getElementById('previewTitle');
  const modalImg = document.getElementById('previewImg');
  const modalLiveLink = document.getElementById('previewLiveLink');
  const modalClose = document.getElementById('previewClose');
  let lastFocus = null;

  function openPreview(src, title, url) {
    if (!modal || !modalImg || !modalTitle) return;
    lastFocus = document.activeElement;
    modalTitle.textContent = title || 'Preview';
    modalImg.src = src;
    modalImg.alt = title || 'Project dashboard preview';
    if (modalLiveLink) {
      if (url) {
        modalLiveLink.href = url;
        modalLiveLink.hidden = false;
      } else {
        modalLiveLink.removeAttribute('href');
        modalLiveLink.hidden = true;
      }
    }
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
  }

  function closePreview() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    }
  }

  document.querySelectorAll('[data-preview-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openPreview(
        btn.getAttribute('data-preview-src'),
        btn.getAttribute('data-preview-title'),
        btn.getAttribute('data-preview-url')
      );
    });
  });

  if (modalClose) modalClose.addEventListener('click', closePreview);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closePreview();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
      closePreview();
    }
  });
})();
