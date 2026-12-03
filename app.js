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

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', resizeCanvas);

  initMobileNav();
  initConnectPopovers();
  preloadImages();
  resizeCanvas();
  updateScrollProgress();
  requestAnimationFrame(render);
})();
