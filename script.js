(function () {
  'use strict';

  // Dynamic year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Dark / Light theme toggle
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

  // Mobile menu
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');

  function setMobileNav(open) {
    if (!mobileMenuBtn || !mobileNav) return;
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileMenuBtn.textContent = open ? 'Close' : 'Menu';
    mobileNav.hidden = !open;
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

  // Active nav link on scroll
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

  // Copy to clipboard
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2000);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied ${value}`);
      } catch {
        const input = document.createElement('input');
        input.value = value;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        showToast(`Copied ${value}`);
      }
    });
  });

  // Technical Notes Modal
  const notes = {
    aquagas: {
      eyebrow: '01 · Capstone Research',
      title: 'AquaGas — Technical Notes',
      summary:
        'Built with a 4-person capstone team under a research adviser to support community waste-to-biogas conversion using fish market and household organic waste in Lapu-Lapu City.',
      architecture: [
        'Flutter & Dart mobile client with separated Admin (Plant Manager) and Operator (User) workflows.',
        'Real-time IoT sensor ingestion for gas monitoring, leak detection alerts, and digester valve control safety interlock.',
        'AI waste-to-gas yield prediction paired with predictive maintenance forecasting via a Biodigester Health Index.',
        'PostgreSQL (Supabase) schema designed for users, telemetry, alerts, devices, collection schedules, and safety thresholds.'
      ],
      stack: 'Flutter · Dart · PostgreSQL (Supabase) · IoT Sensors · AI Prediction',
      repo: null
    },
    tapfolio: {
      eyebrow: '02 · Full-Stack Web Application',
      title: 'TapFolio — Technical Notes',
      summary:
        'Mobile-first Auto Portfolio Generator built for NFC business card sharing, unifying an Auto Design Wizard and a Drag-and-Drop Builder on one JSON document schema.',
      architecture: [
        '48 curated styles (16 families × 3 presets), 14 personalization knobs, 30 palettes, 20 Google font pairings, Style Quiz, and a custom brand-color generator with WCAG contrast guard.',
        '12 block types (~46 responsive variants) with dnd-kit reordering, undo/redo, 1.5s debounced autosave, desktop/tablet/mobile previews, and Vaul mobile bottom sheets.',
        'NFC-ready public /p/[slug] SSR pages, downloadable QR codes (PNG & SVG), ?src=nfc link copying, tap-to-call/email/WhatsApp, and 1-tap .vcf vCard contact export.',
        'Supabase PostgreSQL schema (profiles, portfolios, portfolio_assets, user_themes, favorite_presets) with Row-Level Security (RLS), Google OAuth, view-counter RPC, and Vitest unit tests.'
      ],
      stack: 'Next.js 15 · React 19 · TypeScript · Tailwind CSS · Supabase · dnd-kit · Zustand · Vitest',
      repo: 'https://github.com/ZildjianFreudPino/NFC'
    }
  };

  const modalBackdrop = document.getElementById('projectModal');
  const modalEyebrow = document.getElementById('modalEyebrow');
  const modalTitle = document.getElementById('modalTitle');
  const modalBody = document.getElementById('modalBody');
  const modalClose = document.getElementById('modalClose');
  let lastFocus = null;

  function openModal(key) {
    const item = notes[key];
    if (!item || !modalBackdrop || !modalBody || !modalTitle || !modalEyebrow) return;

    lastFocus = document.activeElement;
    modalEyebrow.textContent = item.eyebrow;
    modalTitle.textContent = item.title;

    const repoHtml = item.repo
      ? `<div class="modal-section"><a class="text-action" href="${item.repo}" target="_blank" rel="noopener noreferrer">Open GitHub Repository ↗</a></div>`
      : '';

    modalBody.innerHTML = `
      <div class="modal-section">
        <h4>Summary</h4>
        <p>${item.summary}</p>
      </div>
      <div class="modal-section">
        <h4>System &amp; Implementation</h4>
        <ul class="modal-list">
          ${item.architecture.map((line) => `<li>${line}</li>`).join('')}
        </ul>
      </div>
      <div class="modal-section">
        <h4>Stack</h4>
        <p class="modal-stack">${item.stack}</p>
      </div>
      ${repoHtml}
    `;

    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    modalClose.focus();
  }

  function closeModal() {
    if (!modalBackdrop) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus && typeof lastFocus.focus === 'function') {
      lastFocus.focus();
    }
  }

  document.querySelectorAll('[data-modal-open]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn.getAttribute('data-modal-open')));
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalBackdrop && !modalBackdrop.hidden) {
      closeModal();
    }
  });
})();
