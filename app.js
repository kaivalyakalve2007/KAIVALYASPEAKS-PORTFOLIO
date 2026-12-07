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

  const GALLERIES = {
    sketches: {
      headingTop: 'COMMERCIAL',
      headingAccent: 'SKETCHES',
      leadLine1: 'Every portrait carries a story.',
      leadLine2: 'Hand-drawn graphite, ink and charcoal commissions.',
      motto: 'MADE BY HAND \u2022 MADE TO MEAN SOMETHING',
      rows: [
        {
          rowClass: 'sketches-row--top',
          items: [
            { src: 'sketches/sketch-01.jpg', title: 'Bansuri Krishna', medium: 'Ink & Graphite on Paper', layout: 'portrait' },
            { src: 'sketches/sketch-02.jpg', title: 'Classical Portrait Study', medium: 'Charcoal & Graphite', layout: 'portrait' },
            { src: 'sketches/sketch-03.jpg', title: 'Devotional Smile', medium: 'Graphite & Charcoal Portrait', layout: 'portrait' },
            { src: 'sketches/sketch-04.jpg', title: 'Shaheed Bhagat Singh', medium: 'Ink Cross-Hatching', layout: 'portrait' },
            { src: 'sketches/sketch-05.jpg', title: 'Chhatrapati Shivaji Maharaj', medium: 'Graphite & Charcoal Commission', layout: 'portrait' }
          ]
        },
        {
          rowClass: 'sketches-row--mid',
          items: [
            { src: 'sketches/sketch-06.jpg', title: 'Dual Swans', medium: 'Charcoal & White Gel Ink', layout: 'landscape' },
            { src: 'sketches/sketch-07.jpg', title: 'Shiva', medium: 'Fine Liner Ink Sketch', layout: 'portrait' },
            { src: 'sketches/sketch-08.jpg', title: 'Sri Raghavendra Swamy', medium: 'Framed Graphite Commission', layout: 'featured' },
            { src: 'sketches/sketch-09.jpg', title: 'Noir Silhouette', medium: 'White Charcoal on Black Paper', layout: 'portrait', darkMat: true },
            { src: 'sketches/sketch-10.jpg', title: 'Gaze', medium: 'Hyper-Real Graphite Study', layout: 'landscape' }
          ]
        },
        {
          rowClass: 'sketches-row--bottom',
          items: [
            { src: 'sketches/sketch-11.jpg', title: 'Radiant Portrait', medium: 'Graphite Pencil on Paper', layout: 'portrait' },
            { src: 'sketches/sketch-12.jpg', title: 'Shadow & Light', medium: 'Soft Charcoal Shade Study', layout: 'portrait' },
            { src: 'sketches/sketch-13.jpg', title: 'Warmth in Monochrome', medium: 'High-Contrast Graphite', layout: 'portrait' },
            { src: 'sketches/sketch-14.jpg', title: 'Hat Warrior', medium: 'Dynamic Ink Sketch', layout: 'portrait' }
          ]
        }
      ]
    },
    photography: {
      headingTop: 'PHOTOGRAPHY',
      headingAccent: 'COLLECTION',
      leadLine1: 'Moments framed in light, shadow and emotion.',
      leadLine2: 'DSLR studies across stage, golden hour, heritage and portraits.',
      motto: 'CAPTURED IN LIGHT \u2022 FRAMED IN TIME',
      bands: [
        {
          ambience: 'stage',
          rows: [
            {
              rowClass: 'sketches-row--top',
              items: [
                { src: 'photos/photo-01.jpg', title: 'Act I: Silence', medium: 'Stage Monologue \u2022 Spotlight', layout: 'portrait' },
                { src: 'photos/photo-13.jpg', title: 'Under the Sunflowers', medium: 'Theatre Stage \u2022 Warm Key Light', layout: 'portrait' },
                { src: 'photos/photo-02.jpg', title: 'Nritya', medium: 'Classical Dance \u2022 Crimson Backdrop', layout: 'featured' },
                { src: 'photos/photo-17.jpg', title: 'Crimson Cadence', medium: 'Live Percussion \u2022 Stage Glow', layout: 'portrait' },
                { src: 'photos/photo-03.jpg', title: 'The Cast Table', medium: 'Stage Ensemble \u2022 Tungsten Wash', layout: 'portrait' }
              ]
            },
            {
              rowClass: 'sketches-row--wide-center',
              items: [
                { src: 'photos/photo-18.jpg', title: 'Firodiya Karandak', medium: 'Merit Honours & Nataraj Trophy', layout: 'wide' }
              ]
            }
          ]
        },
        {
          ambience: 'golden',
          rows: [
            {
              rowClass: 'sketches-row--top',
              items: [
                { src: 'photos/photo-07.jpg', title: 'Between Concrete & Coral', medium: 'Dusk Skyline \u2022 Telephoto', layout: 'portrait' },
                { src: 'photos/photo-16.jpg', title: 'Ember Horizon', medium: 'Crimson Sunset \u2022 Silhouette', layout: 'portrait' },
                { src: 'photos/photo-12.jpg', title: 'Adhyatma', medium: 'Temple Shikhara \u2022 Golden Clouds', layout: 'featured' },
                { src: 'photos/photo-08.jpg', title: 'Evening Palms', medium: 'Amber Sky \u2022 Neighbourhood', layout: 'portrait' },
                { src: 'photos/photo-14.jpg', title: 'City at First Lights', medium: 'Twilight Gradient \u2022 Horizon', layout: 'portrait' }
              ]
            },
            {
              rowClass: 'sketches-row--mid',
              items: [
                { src: 'photos/photo-19.jpg', title: 'Sahyadri Dusk', medium: 'Golden Cloudscape \u2022 Panorama', layout: 'landscape' },
                { src: 'photos/photo-21.jpg', title: 'Spire & Canopy', medium: 'Dusk Silhouette \u2022 Gradient Sky', layout: 'portrait' },
                { src: 'photos/photo-25.jpg', title: 'Blue Hour Lamps', medium: 'Twilight Mist \u2022 Streetlights', layout: 'portrait' },
                { src: 'photos/photo-11.jpg', title: 'River of Tail-Lights', medium: 'Night Canopy \u2022 Motion Glow', layout: 'portrait' },
                { src: 'photos/photo-26.jpg', title: 'Lantern Over Stone', medium: 'Warm Pendant \u2022 Dusk Silhouette', layout: 'landscape' }
              ]
            }
          ]
        },
        {
          ambience: 'heritage',
          rows: [
            {
              rowClass: 'sketches-row--heritage',
              items: [
                { src: 'photos/photo-20.jpg', title: 'Lal Mahal Facade', medium: 'Historic Architecture \u2022 Pune', layout: 'portrait' },
                { src: 'photos/photo-23.jpg', title: 'The Durbar Hall', medium: 'Chandelier & Arches \u2022 Wide Frame', layout: 'landscape' },
                { src: 'photos/photo-22.jpg', title: 'Timber & Basalt', medium: 'Carved Balcony \u2022 Stonework', layout: 'portrait' }
              ]
            },
            {
              rowClass: 'sketches-row--trio',
              items: [
                { src: 'photos/photo-10.jpg', title: 'Morning Sheer', medium: 'Natural Window Light \u2022 Marble', layout: 'portrait' },
                { src: 'photos/photo-24.jpg', title: 'Continental GT', medium: 'Deep Chrome & Crimson \u2022 Macro', layout: 'portrait' },
                { src: 'photos/photo-15.jpg', title: 'Harvest Gold', medium: 'Field Study \u2022 Shallow Depth', layout: 'portrait' }
              ]
            }
          ]
        },
        {
          ambience: 'portraits',
          rows: [
            {
              rowClass: 'sketches-row--bottom',
              items: [
                { src: 'photos/photo-04.jpg', title: 'Market Lanterns', medium: 'Warm Night Portrait \u2022 Bokeh', layout: 'portrait' },
                { src: 'photos/photo-05.jpg', title: 'Market Lanterns (Mono)', medium: 'Monochrome Portrait Study', layout: 'portrait' },
                { src: 'photos/photo-09.jpg', title: 'Mukhota', medium: 'High-Contrast Monochrome', layout: 'portrait' },
                { src: 'photos/photo-06.jpg', title: 'A Portrait Gifted', medium: 'Candid Moment \u2022 Shraddha Kapoor', layout: 'portrait' }
              ]
            }
          ]
        }
      ]
    }
  };

  function initCuratedGalleries() {
    const modal = document.getElementById('gallery-modal');
    const wall = document.getElementById('gallery-wall');
    const counter = document.getElementById('gallery-counter');
    const heading = document.getElementById('gallery-heading');
    const lead = document.getElementById('gallery-lead');
    const motto = document.getElementById('gallery-motto');
    const closeBtn = document.getElementById('gallery-close-btn');
    const exploreBtn = document.getElementById('gallery-explore-btn');
    const focusStage = document.getElementById('gallery-focus-stage');
    const focusImg = document.getElementById('gallery-focus-img');
    const focusIndex = document.getElementById('gallery-focus-index');
    const focusTitle = document.getElementById('gallery-focus-title');
    const focusMedium = document.getElementById('gallery-focus-medium');
    const focusClose = document.getElementById('gallery-focus-close');
    const focusBack = document.getElementById('gallery-focus-back');
    const focusPrev = document.getElementById('gallery-focus-prev');
    const focusNext = document.getElementById('gallery-focus-next');
    const triggers = document.querySelectorAll('[data-open-gallery]');

    if (!modal || !wall || !triggers.length) return;

    let currentItems = [];
    let activeIndex = 0;

    const formatNum = (idx) => {
      const total = currentItems.length;
      return `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    };

    function createFrameCard(item, index) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `sketch-frame-card sketch-frame-card--${item.layout}${item.darkMat ? ' sketch-frame-card--dark-mat' : ''}`;
      card.style.setProperty('--stagger', String(Math.min(index, 18)));
      card.setAttribute('aria-label', `View ${item.title} (${index + 1} of ${currentItems.length})`);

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

      return card;
    }

    function renderRow(rowSpec) {
      const rowEl = document.createElement('div');
      rowEl.className = `sketches-row ${rowSpec.rowClass}`;
      rowSpec.items.forEach((item) => {
        const globalIdx = currentItems.length;
        currentItems.push(item);
        rowEl.appendChild(createFrameCard(item, globalIdx));
      });
      return rowEl;
    }

    function buildGallery(mode) {
      const config = GALLERIES[mode] || GALLERIES.sketches;
      modal.setAttribute('data-mode', mode);
      modal.setAttribute('aria-label', `${config.headingTop} ${config.headingAccent}`);

      if (heading) {
        heading.textContent = '';
        heading.append(document.createTextNode(config.headingTop), document.createElement('br'));
        const accentSpan = document.createElement('span');
        accentSpan.className = 'text-orange';
        accentSpan.textContent = config.headingAccent;
        heading.appendChild(accentSpan);
      }
      if (lead) {
        lead.textContent = '';
        lead.append(
          document.createTextNode(config.leadLine1),
          document.createElement('br'),
          document.createTextNode(config.leadLine2)
        );
      }
      if (motto) motto.textContent = config.motto;

      wall.textContent = '';
      currentItems = [];

      if (config.bands) {
        config.bands.forEach((band) => {
          const bandEl = document.createElement('div');
          bandEl.className = `photo-ambience-band photo-ambience-band--${band.ambience}`;
          band.rows.forEach((rowSpec) => bandEl.appendChild(renderRow(rowSpec)));
          wall.appendChild(bandEl);
        });
      } else if (config.rows) {
        config.rows.forEach((rowSpec) => wall.appendChild(renderRow(rowSpec)));
      }
    }

    function showWork(index) {
      if (!currentItems.length) return;
      activeIndex = (index + currentItems.length) % currentItems.length;
      const item = currentItems[activeIndex];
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
      showWork(index);
      modal.classList.add('is-focused');
      if (focusStage) focusStage.setAttribute('aria-hidden', 'false');
    }

    function closeFocus() {
      modal.classList.remove('is-focused');
      if (focusStage) focusStage.setAttribute('aria-hidden', 'true');
    }

    function openGallery(mode) {
      closeFocus();
      buildGallery(mode);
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
      const mode = trigger.getAttribute('data-open-gallery');
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        openGallery(mode);
      });
      trigger.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openGallery(mode);
        }
      });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeGallery);
    if (exploreBtn) exploreBtn.addEventListener('click', () => openFocus(0));
    if (focusClose) focusClose.addEventListener('click', closeFocus);
    if (focusBack) focusBack.addEventListener('click', closeFocus);
    if (focusPrev) focusPrev.addEventListener('click', () => showWork(activeIndex - 1));
    if (focusNext) focusNext.addEventListener('click', () => showWork(activeIndex + 1));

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
          showWork(deltaX > 0 ? activeIndex - 1 : activeIndex + 1);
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
        if (event.key === 'ArrowLeft') showWork(activeIndex - 1);
        if (event.key === 'ArrowRight') showWork(activeIndex + 1);
      }
    });
  }

  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', resizeCanvas);

  initMobileNav();
  initConnectPopovers();
  initCuratedGalleries();
  preloadImages();
  resizeCanvas();
  updateScrollProgress();
  requestAnimationFrame(render);
})();
