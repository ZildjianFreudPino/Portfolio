(function () {
  'use strict';

  const root = document.documentElement;
  const themeMeta = document.querySelector('meta[name="theme-color"]');

  // 1. Year & Live Cebu (UTC+8) Clock
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const clockEl = document.getElementById('localClock');
  function updateClock() {
    if (!clockEl) return;
    try {
      const timeStr = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Manila',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date());
      clockEl.textContent = `${timeStr} PHT`;
    } catch {
      clockEl.textContent = 'UTC+8';
    }
  }
  updateClock();
  setInterval(updateClock, 30000);

  // Platform shortcut label
  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent);
  const cmdKbd = document.getElementById('cmdKbd');
  if (cmdKbd && isMac) cmdKbd.textContent = '⌘K';

  // 2. Scroll Reading Progress Bar
  const progressBar = document.getElementById('scrollProgress');
  function updateProgress() {
    if (!progressBar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    progressBar.style.width = `${pct}%`;
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // 3. Dark / Light Theme Toggle
  const themeToggle = document.getElementById('themeToggle');
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    localStorage.setItem('zfp-theme', theme);
    if (themeMeta) {
      themeMeta.setAttribute('content', theme === 'dark' ? '#0a0a0b' : '#fafaf9');
    }
  }
  function toggleTheme() {
    const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    showToast(`Switched to ${next} theme`);
  }
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);

  // 4. Mobile Navigation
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
      setMobileNav(mobileMenuBtn.getAttribute('aria-expanded') !== 'true');
    });
    mobileNav.querySelectorAll('a, button').forEach((el) => {
      el.addEventListener('click', () => setMobileNav(false));
    });
  }

  // 5. Active Navigation Scrollspy
  const navLinks = Array.from(document.querySelectorAll('.nav-desktop .nav-link'));
  const navSections = navLinks
    .map((l) => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);

  if (navSections.length && 'IntersectionObserver' in window) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === `#${id}`));
        });
      },
      { rootMargin: '-25% 0px -65% 0px' }
    );
    navSections.forEach((s) => spy.observe(s));
  }

  // 6. Scroll Reveal
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealEls.forEach((el) => revObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // 7. Toast & Clipboard Helper
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  async function copyText(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      showToast(label || `Copied ${value}`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(label || `Copied ${value}`);
    }
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-copy');
      if (val) copyText(val);
    });
  });

  // 8. Interactive Project Galleries + Fullscreen Lightbox
  const galleries = {};

  document.querySelectorAll('[data-gallery]').forEach((stage) => {
    const key = stage.getAttribute('data-gallery');
    const thumbs = Array.from(stage.querySelectorAll('[data-slide]'));
    const activeImg = stage.querySelector('[data-active-img]');
    const counterEl = stage.querySelector('[data-counter]');
    const urlEl = stage.querySelector('[data-stage-url]');
    const roleEl = stage.querySelector('[data-caption-role]');
    const titleEl = stage.querySelector('[data-caption-title]');
    const descEl = stage.querySelector('[data-caption-desc]');
    const prevBtn = stage.querySelector('[data-prev]');
    const nextBtn = stage.querySelector('[data-next]');
    const expandBtns = stage.querySelectorAll('[data-expand]');

    const slides = thumbs.map((t) => ({
      src: t.getAttribute('data-src') || '',
      url: t.getAttribute('data-url') || '',
      role: t.getAttribute('data-role') || '',
      title: t.getAttribute('data-title') || '',
      desc: t.getAttribute('data-desc') || '',
    }));

    const state = {
      key,
      name: key === 'aquagas' ? 'AquaGas' : 'TapFolio',
      index: 0,
      slides,
      goTo(idx) {
        const len = slides.length;
        state.index = ((idx % len) + len) % len;
        const slide = slides[state.index];

        if (activeImg) {
          activeImg.classList.add('is-fading');
          setTimeout(() => {
            activeImg.src = slide.src;
            activeImg.alt = `${state.name} — ${slide.title}`;
            activeImg.classList.remove('is-fading');
          }, 110);
        }
        if (counterEl) {
          counterEl.textContent = `${String(state.index + 1).padStart(2, '0')} / ${String(len).padStart(2, '0')}`;
        }
        if (urlEl && slide.url) urlEl.textContent = slide.url;
        if (roleEl) roleEl.textContent = slide.role;
        if (titleEl) titleEl.textContent = slide.title;
        if (descEl) descEl.textContent = slide.desc;

        thumbs.forEach((btn, i) => {
          const active = i === state.index;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-selected', String(active));
        });
      },
    };

    galleries[key] = state;

    thumbs.forEach((btn, idx) => {
      btn.addEventListener('click', () => state.goTo(idx));
    });
    if (prevBtn) prevBtn.addEventListener('click', () => state.goTo(state.index - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => state.goTo(state.index + 1));
    expandBtns.forEach((btn) => {
      btn.addEventListener('click', () => openLightbox(key, state.index));
    });
  });

  document.querySelectorAll('[data-open-lightbox]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-open-lightbox');
      const g = galleries[key];
      if (g) openLightbox(key, g.index);
    });
  });

  // Lightbox Controller
  const lightbox = document.getElementById('lightbox');
  const lbProject = document.getElementById('lightboxProject');
  const lbCounter = document.getElementById('lightboxCounter');
  const lbImg = document.getElementById('lightboxImg');
  const lbRole = document.getElementById('lightboxRole');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbDesc = document.getElementById('lightboxDesc');
  const lbPrev = document.getElementById('lightboxPrev');
  const lbNext = document.getElementById('lightboxNext');
  const lbClose = document.getElementById('lightboxClose');

  let lbState = { key: null, index: 0, lastFocus: null };

  function renderLightbox() {
    const g = galleries[lbState.key];
    if (!g) return;
    const len = g.slides.length;
    lbState.index = ((lbState.index % len) + len) % len;
    const s = g.slides[lbState.index];
    if (lbProject) lbProject.textContent = g.name;
    if (lbCounter) lbCounter.textContent = `${String(lbState.index + 1).padStart(2, '0')} / ${String(len).padStart(2, '0')}`;
    if (lbImg) {
      lbImg.src = s.src;
      lbImg.alt = `${g.name} — ${s.title}`;
    }
    if (lbRole) lbRole.textContent = s.role;
    if (lbTitle) lbTitle.textContent = s.title;
    if (lbDesc) lbDesc.textContent = s.desc;
    // Keep inline gallery synced
    g.goTo(lbState.index);
  }

  function openLightbox(key, index) {
    if (!lightbox || !galleries[key]) return;
    lbState = { key, index, lastFocus: document.activeElement };
    renderLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lbState.lastFocus && typeof lbState.lastFocus.focus === 'function') {
      lbState.lastFocus.focus();
    }
  }

  if (lbPrev) lbPrev.addEventListener('click', () => { lbState.index -= 1; renderLightbox(); });
  if (lbNext) lbNext.addEventListener('click', () => { lbState.index += 1; renderLightbox(); });
  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  // 9. Engineering Detail Tabs (Overview / Architecture / Database)
  document.querySelectorAll('[data-tab-group]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const group = tabBtn.getAttribute('data-tab-group');
      const targetTab = tabBtn.getAttribute('data-tab');

      document.querySelectorAll(`[data-tab-group="${group}"]`).forEach((b) => {
        const active = b === tabBtn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });

      document.querySelectorAll(`[data-panel-group="${group}"]`).forEach((panel) => {
        panel.hidden = panel.getAttribute('data-panel') !== targetTab;
      });
    });
  });

  // 10. Interactive Skills Filter & Project Cross-Reference
  const filterBtns = document.querySelectorAll('[data-skill-filter]');
  const skillRows = document.querySelectorAll('#skillsLedger [data-skill-cat]');
  const skillContextBar = document.getElementById('skillContextBar');
  const skillContextText = document.getElementById('skillContextText');
  const skillContextLink = document.getElementById('skillContextLink');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-skill-filter');
      filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      skillRows.forEach((row) => {
        row.hidden = cat !== 'all' && row.getAttribute('data-skill-cat') !== cat;
      });
    });
  });

  const interactiveChips = document.querySelectorAll('button.skill-chip');
  interactiveChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const already = chip.classList.contains('is-selected');
      interactiveChips.forEach((c) => c.classList.remove('is-selected'));
      if (already) {
        if (skillContextBar) skillContextBar.hidden = true;
        return;
      }
      chip.classList.add('is-selected');
      const usedIn = chip.getAttribute('data-used-in');
      const target = chip.getAttribute('data-target') || '#projects';
      if (skillContextText) {
        skillContextText.textContent = `${chip.textContent.trim()} — applied in ${usedIn}`;
      }
      if (skillContextLink) {
        skillContextLink.setAttribute('href', target);
        skillContextLink.textContent = `View ${usedIn} ↑`;
      }
      if (skillContextBar) skillContextBar.hidden = false;
    });
  });

  // 11. Quick Message Composer (Static mailto + Copy)
  const msgForm = document.getElementById('messageForm');
  const copyDraftBtn = document.getElementById('copyDraftBtn');

  function buildDraft() {
    const topic = document.getElementById('msgTopic')?.value || 'Portfolio Inquiry';
    const name = (document.getElementById('msgName')?.value || '').trim();
    const body = (document.getElementById('msgBody')?.value || '').trim();
    const subject = name ? `${topic} — ${name}` : topic;
    const text = `Hi Zildjian,\n\n${body || 'I came across your portfolio and would like to connect.'}\n\nBest,\n${name || ''}`.trim();
    return { subject, text };
  }

  if (msgForm) {
    msgForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const { subject, text } = buildDraft();
      const mailto = `mailto:zildjianpino7@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      window.location.href = mailto;
      showToast('Opening email client…');
    });
  }

  if (copyDraftBtn) {
    copyDraftBtn.addEventListener('click', () => {
      const { subject, text } = buildDraft();
      copyText(`Subject: ${subject}\n\n${text}`, 'Copied message draft');
    });
  }

  // 12. Command Palette (Ctrl+K / Cmd+K)
  const cmdPalette = document.getElementById('cmdPalette');
  const cmdInput = document.getElementById('cmdInput');
  const cmdList = document.getElementById('cmdList');
  const cmdTriggers = [
    document.getElementById('cmdTrigger'),
    document.getElementById('mobileCmdBtn'),
    document.getElementById('footerCmdBtn'),
  ].filter(Boolean);

  const commands = [
    { label: 'View Project: AquaGas (AI-IoT Biogas App)', hint: 'Jump', keywords: 'aquagas flutter iot biogas project', run: () => scrollToEl('#project-aquagas') },
    { label: 'View Project: TapFolio (NFC Portfolio Builder)', hint: 'Jump', keywords: 'tapfolio nextjs nfc web project', run: () => scrollToEl('#project-tapfolio') },
    { label: 'Browse AquaGas Screenshots', hint: 'Gallery', keywords: 'photos images aquagas screens', run: () => openLightbox('aquagas', 0) },
    { label: 'Browse TapFolio Screenshots', hint: 'Gallery', keywords: 'photos images tapfolio screens', run: () => openLightbox('tapfolio', 0) },
    { label: 'Go to Technical Skills', hint: 'Section', keywords: 'skills stack flutter nextjs postgres', run: () => scrollToEl('#skills') },
    { label: 'Go to Education & Certifications', hint: 'Section', keywords: 'education topcit ccna cisco ojt', run: () => scrollToEl('#background') },
    { label: 'Go to Contact', hint: 'Section', keywords: 'contact message internship hire', run: () => scrollToEl('#contact') },
    { label: 'Copy Email (zildjianpino7@gmail.com)', hint: 'Copy', keywords: 'email mail contact', run: () => copyText('zildjianpino7@gmail.com') },
    { label: 'Copy Phone (+63 994 644 0156)', hint: 'Copy', keywords: 'phone number mobile', run: () => copyText('+63 994 644 0156') },
    { label: 'Open LinkedIn Profile', hint: 'External ↗', keywords: 'linkedin social profile', run: () => window.open('https://www.linkedin.com/in/zildjian-freud-pino-23a646361', '_blank', 'noopener') },
    { label: 'Open GitHub Profile', hint: 'External ↗', keywords: 'github code repos', run: () => window.open('https://github.com/ZildjianFreudPino', '_blank', 'noopener') },
    { label: 'Toggle Dark / Light Theme', hint: 'Theme', keywords: 'dark light mode appearance', run: toggleTheme },
  ];

  let cmdFiltered = commands;
  let cmdActiveIndex = 0;
  let cmdLastFocus = null;

  function scrollToEl(selector) {
    const el = document.querySelector(selector);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }

  function renderCmdList() {
    if (!cmdList) return;
    if (!cmdFiltered.length) {
      cmdList.innerHTML = '<div class="cmd-empty">No matching actions</div>';
      return;
    }
    cmdList.innerHTML = cmdFiltered
      .map(
        (c, i) => `
          <button type="button" class="cmd-item ${i === cmdActiveIndex ? 'is-active' : ''}" role="option" aria-selected="${i === cmdActiveIndex}" data-cmd-idx="${i}">
            <span>${c.label}</span>
            <span class="cmd-item-hint">${c.hint}</span>
          </button>`
      )
      .join('');

    cmdList.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-cmd-idx'));
        executeCmd(idx);
      });
    });
  }

  function executeCmd(idx) {
    const cmd = cmdFiltered[idx];
    closeCmd();
    if (cmd) cmd.run();
  }

  function openCmd() {
    if (!cmdPalette || !cmdInput) return;
    cmdLastFocus = document.activeElement;
    cmdInput.value = '';
    cmdFiltered = commands;
    cmdActiveIndex = 0;
    renderCmdList();
    cmdPalette.hidden = false;
    document.body.style.overflow = 'hidden';
    cmdInput.focus();
  }

  function closeCmd() {
    if (!cmdPalette || cmdPalette.hidden) return;
    cmdPalette.hidden = true;
    document.body.style.overflow = '';
    if (cmdLastFocus && typeof cmdLastFocus.focus === 'function') {
      cmdLastFocus.focus();
    }
  }

  cmdTriggers.forEach((t) => t.addEventListener('click', openCmd));

  if (cmdInput) {
    cmdInput.addEventListener('input', () => {
      const q = cmdInput.value.trim().toLowerCase();
      cmdFiltered = q
        ? commands.filter((c) => `${c.label} ${c.keywords}`.toLowerCase().includes(q))
        : commands;
      cmdActiveIndex = 0;
      renderCmdList();
    });

    cmdInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cmdFiltered.length) {
          cmdActiveIndex = (cmdActiveIndex + 1) % cmdFiltered.length;
          renderCmdList();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdFiltered.length) {
          cmdActiveIndex = (cmdActiveIndex - 1 + cmdFiltered.length) % cmdFiltered.length;
          renderCmdList();
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (cmdFiltered.length) executeCmd(cmdActiveIndex);
      }
    });
  }

  if (cmdPalette) {
    cmdPalette.addEventListener('click', (e) => {
      if (e.target === cmdPalette) closeCmd();
    });
  }

  // Global Keyboard Shortcuts
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdPalette && !cmdPalette.hidden) closeCmd();
      else {
        closeLightbox();
        openCmd();
      }
      return;
    }

    if (e.key === 'Escape') {
      if (cmdPalette && !cmdPalette.hidden) closeCmd();
      else if (lightbox && !lightbox.hidden) closeLightbox();
      return;
    }

    if (lightbox && !lightbox.hidden) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        lbState.index -= 1;
        renderLightbox();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        lbState.index += 1;
        renderLightbox();
      }
    }
  });
})();
