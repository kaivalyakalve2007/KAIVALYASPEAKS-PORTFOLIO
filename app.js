(function () {
  'use strict';

  const TOTAL_FRAMES = 300;
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const heroTrack = document.getElementById('hero-track');
  const heroWrapper = document.querySelector('.hero-wrapper');

  const images = [];
  let currentFrame = 1;
  let targetFrame = 1;
  let lastDrawnFrame = -1;

  const pad = (num) => String(num).padStart(3, '0');
  const getFrameSrc = (index) => `ezgif-frame-${pad(index)}.jpg`;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    lastDrawnFrame = -1;
    drawFrame(Math.round(currentFrame));
  }

  function getReadyImage(frameIndex) {
    const direct = images[frameIndex - 1];
    if (direct && direct.complete && direct.naturalWidth > 0) {
      return direct;
    }
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const prev = images[frameIndex - 1 - offset];
      if (prev && prev.complete && prev.naturalWidth > 0) return prev;
      const next = images[frameIndex - 1 + offset];
      if (next && next.complete && next.naturalWidth > 0) return next;
    }
    return null;
  }

  function drawFrame(frameIndex) {
    if (frameIndex === lastDrawnFrame) return;

    const img = getReadyImage(frameIndex);
    if (!img) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = ch > cw ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
    const rw = iw * scale;
    const rh = ih * scale;
    const rx = (cw - rw) / 2;
    const ry = (ch - rh) / 2;

    ctx.fillStyle = '#07080a';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, rx, ry, rw, rh);

    if (images[frameIndex - 1] === img) {
      lastDrawnFrame = frameIndex;
    }
  }

  function updateScrollProgress() {
    if (!heroTrack) return;

    const scrollY = window.scrollY || window.pageYOffset;
    const heroHeight = heroTrack.offsetHeight;
    const maxHeroScroll = Math.max(1, heroHeight - window.innerHeight);

    // Calculate progress within hero track (0 to 1)
    const progress = Math.max(0, Math.min(1, scrollY / maxHeroScroll));
    targetFrame = 1 + progress * (TOTAL_FRAMES - 1);

    // Subtle fadeout of hero text as content sections slide up
    if (heroWrapper) {
      if (progress > 0.8) {
        const fade = (progress - 0.8) / 0.2;
        heroWrapper.style.opacity = String(Math.max(0, 1 - fade));
        heroWrapper.style.transform = `translateY(-${fade * 30}px)`;
      } else {
        heroWrapper.style.opacity = '1';
        heroWrapper.style.transform = 'translateY(0)';
      }
    }
  }

  function preloadImages() {
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      images.push(new Image());
    }

    // Prioritize frame 1, then coarse keyframes, then remaining frames
    const order = [1];
    for (let i = 5; i <= TOTAL_FRAMES; i += 5) order.push(i);
    for (let i = 2; i <= TOTAL_FRAMES; i++) {
      if (i % 5 !== 0) order.push(i);
    }

    let cursor = 0;
    const CONCURRENCY = 6;

    function loadNext() {
      if (cursor >= order.length) return;
      const frameNum = order[cursor++];
      const img = images[frameNum - 1];

      const onDone = () => {
        if (frameNum === 1) {
          resizeCanvas();
          drawFrame(1);
        }
        loadNext();
      };

      img.onload = onDone;
      img.onerror = onDone;
      img.src = getFrameSrc(frameNum);
    }

    loadNext();
    setTimeout(() => {
      for (let w = 1; w < CONCURRENCY; w++) {
        loadNext();
      }
    }, 50);
  }

  function render() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) > 0.001) {
      currentFrame += diff * 0.14;
    } else {
      currentFrame = targetFrame;
    }

    const frameToDraw = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(currentFrame)));
    drawFrame(frameToDraw);

    requestAnimationFrame(render);
  }

  function initMobileNav() {
    const toggle = document.querySelector('.mobile-nav-toggle');
    const drawer = document.getElementById('mobile-nav-drawer');
    if (!toggle || !drawer) return;

    function setOpen(open) {
      toggle.classList.toggle('is-open', open);
      drawer.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    }

    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = !drawer.classList.contains('is-open');
      setOpen(willOpen);
      if (willOpen) {
        document.querySelectorAll('.connect-popover-wrap.is-open').forEach((wrap) => {
          wrap.classList.remove('is-open');
          const btn = wrap.querySelector('.connect-trigger');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        });
      }
    });

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.navbar')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    });
  }

  function initConnectPopovers() {
    const wraps = Array.from(document.querySelectorAll('.connect-popover-wrap'));
    if (!wraps.length) return;

    function closeAll(exceptWrap) {
      wraps.forEach((wrap) => {
        if (wrap === exceptWrap) return;
        wrap.classList.remove('is-open');
        const btn = wrap.querySelector('.connect-trigger');
        if (btn) btn.setAttribute('aria-expanded', 'false');
      });
    }

    wraps.forEach((wrap) => {
      const trigger = wrap.querySelector('.connect-trigger');
      if (!trigger) return;

      trigger.addEventListener('click', (event) => {
        event.stopPropagation();
        const willOpen = !wrap.classList.contains('is-open');
        closeAll(willOpen ? wrap : null);
        wrap.classList.toggle('is-open', willOpen);
        trigger.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) {
          const toggle = document.querySelector('.mobile-nav-toggle');
          const drawer = document.getElementById('mobile-nav-drawer');
          if (toggle && drawer) {
            toggle.classList.remove('is-open');
            drawer.classList.remove('is-open');
            toggle.setAttribute('aria-expanded', 'false');
          }
        }
      });
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.connect-popover-wrap')) {
        closeAll(null);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeAll(null);
      }
    });
  }

  const SKETCHES_DATA = [
    { src: 'sketches/sketch-01.jpg', title: 'Bansuri Krishna', medium: 'Ink & Graphite on Paper', layout: 'portrait', row: 'top' },
    { src: 'sketches/sketch-02.jpg', title: 'Classical Portrait Study', medium: 'Charcoal & Graphite', layout: 'portrait', row: 'top' },
    { src: 'sketches/sketch-03.jpg', title: 'Devotional Smile', medium: 'Graphite & Charcoal Portrait', layout: 'portrait', row: 'top' },
    { src: 'sketches/sketch-04.jpg', title: 'Shaheed Bhagat Singh', medium: 'Ink Cross-Hatching', layout: 'portrait', row: 'top' },
    { src: 'sketches/sketch-05.jpg', title: 'Chhatrapati Shivaji Maharaj', medium: 'Graphite & Charcoal Commission', layout: 'portrait', row: 'top' },
    { src: 'sketches/sketch-06.jpg', title: 'Dual Swans', medium: 'Charcoal & White Gel Ink', layout: 'landscape', row: 'mid' },
    { src: 'sketches/sketch-07.jpg', title: 'Shiva', medium: 'Fine Liner Ink Sketch', layout: 'portrait', row: 'mid' },
    { src: 'sketches/sketch-08.jpg', title: 'Sri Raghavendra Swamy', medium: 'Framed Graphite Commission', layout: 'featured', row: 'mid' },
    { src: 'sketches/sketch-09.jpg', title: 'Noir Silhouette', medium: 'White Charcoal on Black Paper', layout: 'portrait', row: 'mid', darkMat: true },
    { src: 'sketches/sketch-10.jpg', title: 'Gaze', medium: 'Hyper-Real Graphite Study', layout: 'landscape', row: 'mid' },
    { src: 'sketches/sketch-11.jpg', title: 'Radiant Portrait', medium: 'Graphite Pencil on Paper', layout: 'portrait', row: 'bottom' },
    { src: 'sketches/sketch-12.jpg', title: 'Shadow & Light', medium: 'Soft Charcoal Shade Study', layout: 'portrait', row: 'bottom' },
    { src: 'sketches/sketch-13.jpg', title: 'Warmth in Monochrome', medium: 'High-Contrast Graphite', layout: 'portrait', row: 'bottom' },
    { src: 'sketches/sketch-14.jpg', title: 'Hat Warrior', medium: 'Dynamic Ink Sketch', layout: 'portrait', row: 'bottom' }
  ];

  function initSketchesGallery() {
    const modal = document.getElementById('sketches-gallery-modal');
    const wall = document.getElementById('sketches-wall');
    const counter = document.getElementById('sketches-counter');
    const closeBtn = document.getElementById('sketches-close-btn');
    const exploreBtn = document.getElementById('sketches-explore-btn');
    const focusStage = document.getElementById('sketch-focus-stage');
    const focusImg = document.getElementById('sketch-focus-img');
    const focusIndex = document.getElementById('sketch-focus-index');
    const focusTitle = document.getElementById('sketch-focus-title');
    const focusMedium = document.getElementById('sketch-focus-medium');
    const focusClose = document.getElementById('sketch-focus-close');
    const focusBack = document.getElementById('sketch-focus-back');
    const focusPrev = document.getElementById('sketch-focus-prev');
    const focusNext = document.getElementById('sketch-focus-next');
    const triggers = document.querySelectorAll('[data-open-sketches]');

    if (!modal || !wall || !triggers.length) return;

    const total = SKETCHES_DATA.length;
    const formatNum = (idx) => `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    let activeIndex = 0;

    const rows = {
      top: document.createElement('div'),
      mid: document.createElement('div'),
      bottom: document.createElement('div')
    };
    rows.top.className = 'sketches-row sketches-row--top';
    rows.mid.className = 'sketches-row sketches-row--mid';
    rows.bottom.className = 'sketches-row sketches-row--bottom';

    SKETCHES_DATA.forEach((item, index) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `sketch-frame-card sketch-frame-card--${item.layout}${item.darkMat ? ' sketch-frame-card--dark-mat' : ''}`;
      card.style.setProperty('--stagger', String(index));
      card.setAttribute('aria-label', `View ${item.title} (${index + 1} of ${total})`);

      const mat = document.createElement('div');
      mat.className = 'sketch-frame-mat';

      const img = document.createElement('img');
      img.src = item.src;
      img.alt = `${item.title} — ${item.medium}`;
      img.loading = 'lazy';

      const dot = document.createElement('span');
      dot.className = 'sketch-frame-dot';
      dot.setAttribute('aria-hidden', 'true');

      const overlay = document.createElement('div');
      overlay.className = 'sketch-frame-overlay';

      const titleEl = document.createElement('span');
      titleEl.className = 'sketch-frame-title';
      titleEl.textContent = item.title;

      const subEl = document.createElement('span');
      subEl.className = 'sketch-frame-sub';
      subEl.textContent = item.medium;

      overlay.append(titleEl, subEl);
      mat.append(img, overlay);
      card.append(mat, dot);

      card.addEventListener('mousemove', (event) => {
        const rect = card.getBoundingClientRect();
        const xPct = ((event.clientX - rect.left) / rect.width) * 100;
        const yPct = ((event.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${xPct.toFixed(1)}%`);
        card.style.setProperty('--my', `${yPct.toFixed(1)}%`);
      });

      const updateCounter = () => {
        if (counter) counter.textContent = formatNum(index);
      };
      card.addEventListener('mouseenter', updateCounter);
      card.addEventListener('focus', updateCounter);
      card.addEventListener('click', () => openFocus(index));

      rows[item.row].appendChild(card);
    });

    wall.append(rows.top, rows.mid, rows.bottom);

    function showSketch(index) {
      activeIndex = (index + total) % total;
      const item = SKETCHES_DATA[activeIndex];
      const label = formatNum(activeIndex);
      if (focusImg) {
        focusImg.src = item.src;
        focusImg.alt = `${item.title} — ${item.medium}`;
      }
      if (focusIndex) focusIndex.textContent = label;
      if (focusTitle) focusTitle.textContent = item.title;
      if (focusMedium) focusMedium.textContent = item.medium;
      if (counter) counter.textContent = label;
    }

    function openFocus(index) {
      showSketch(index);
      modal.classList.add('is-focused');
      if (focusStage) focusStage.setAttribute('aria-hidden', 'false');
    }

    function closeFocus() {
      modal.classList.remove('is-focused');
      if (focusStage) focusStage.setAttribute('aria-hidden', 'true');
    }

    function openGallery() {
      closeFocus();
      if (counter) counter.textContent = formatNum(0);
      modal.scrollTop = 0;
      modal.classList.remove('is-open');
      void modal.offsetWidth;
      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('sketches-open');
    }

    function closeGallery() {
      closeFocus();
      modal.classList.remove('is-open');
      modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('sketches-open');
    }

    triggers.forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        openGallery();
      });
      trigger.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openGallery();
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeGallery);
    if (exploreBtn) exploreBtn.addEventListener('click', () => openFocus(0));
    if (focusClose) focusClose.addEventListener('click', closeFocus);
    if (focusBack) focusBack.addEventListener('click', closeFocus);
    if (focusPrev) focusPrev.addEventListener('click', () => showSketch(activeIndex - 1));
    if (focusNext) focusNext.addEventListener('click', () => showSketch(activeIndex + 1));

    if (focusStage) {
      focusStage.addEventListener('click', (event) => {
        if (!event.target.closest('.sketch-focus-frame, .sketch-focus-nav, .sketch-focus-close')) {
          closeFocus();
        }
      });

      let touchStartX = 0;
      focusStage.addEventListener('touchstart', (event) => {
        touchStartX = event.changedTouches[0].clientX;
      }, { passive: true });
      focusStage.addEventListener('touchend', (event) => {
        const deltaX = event.changedTouches[0].clientX - touchStartX;
        if (Math.abs(deltaX) > 48) {
          showSketch(deltaX > 0 ? activeIndex - 1 : activeIndex + 1);
        }
      }, { passive: true });
    }

    document.addEventListener('keydown', (event) => {
      if (!modal.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        if (modal.classList.contains('is-focused')) {
          closeFocus();
        } else {
          closeGallery();
        }
      } else if (modal.classList.contains('is-focused')) {
        if (event.key === 'ArrowLeft') showSketch(activeIndex - 1);
        if (event.key === 'ArrowRight') showSketch(activeIndex + 1);
      }
    });
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', resizeCanvas);

  initMobileNav();
  initConnectPopovers();
  initSketchesGallery();
  preloadImages();
  resizeCanvas();
  updateScrollProgress();
  requestAnimationFrame(render);
})();
