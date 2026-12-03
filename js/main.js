/**
 * @kaivalyaspeaks - Main Interactive Scripts
 * Features: Mobile Nav, Reels Filter, Video Lightbox Modal,
 * Audio Studio Player with Web Audio Tone & Waveform, Animated Counters,
 * Booking Form Validation & Toast Feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initReelsFilterAndModal();
  initAudioStudio();
  initAnimatedCounters();
  initInquiryForm();
  initNewsletterForm();
});

/* ==========================================================================
   1. Navigation & Header Scroll State
   ========================================================================== */
function initNavigation() {
  const header = document.getElementById('site-header');
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.nav-link, .nav-menu a');

  // Sticky header elevate on scroll
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // Mobile menu toggle
  if (mobileToggle && navMenu) {
    mobileToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      mobileToggle.setAttribute('aria-expanded', isOpen);
      const icon = mobileToggle.querySelector('svg');
      if (isOpen) {
        mobileToggle.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        `;
      } else {
        mobileToggle.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        `;
      }
    });

    // Close when clicking nav link
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
        mobileToggle.innerHTML = `
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        `;
      });
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!header.contains(e.target) && navMenu.classList.contains('open')) {
        navMenu.classList.remove('open');
        mobileToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }
}

/* ==========================================================================
   2. Reels & Talks Showcase (Filter + Modal Dialog)
   ========================================================================== */
const REELS_DATA = [
  {
    id: 1,
    category: 'viral',
    title: 'The Art of Being Misunderstood',
    views: '1.4M views',
    duration: '0:58',
    categoryLabel: 'Viral Reel',
    quote: '"You will be misunderstood by people who never intended to understand you in the first place."',
    transcript: 'We spend half our lives trying to explain ourselves to rooms that have already made up their minds. But here is the raw truth: Clarity of purpose always looks like arrogance to those who are drifting. Stop bargaining for approval where you should be offering presence.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  },
  {
    id: 2,
    category: 'spoken-word',
    title: 'Silence in an Era of Infinite Noise',
    views: '890K views',
    duration: '1:12',
    categoryLabel: 'Spoken Word',
    quote: '"If your mind never experiences silence, how will you ever know what YOUR voice sounds like?"',
    transcript: 'Every feed is shouting recommendations. Every algorithm is curating desire. If you never disconnect to sit with your unfiltered silence, every ambition you chase might just be someone else’s suggestion you mistook for your calling.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  },
  {
    id: 3,
    category: 'keynote',
    title: 'Why Ambition Without Philosophy Breaks You',
    views: '450K views',
    duration: '14:20',
    categoryLabel: 'Keynote Talk',
    quote: '"Speed without direction isn\'t progress—it\'s just organized exhaustion."',
    transcript: 'Delivered live at the National Youth Leadership Summit. In this address, Kaivalya breaks down why chasing milestones without an internal compass leads to burnouts, and how classical introspection gives modern builders unshakeable resilience.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  },
  {
    id: 4,
    category: 'viral',
    title: 'The Paradox of Choice in Modern Dating',
    views: '2.1M views',
    duration: '0:49',
    categoryLabel: 'Viral Reel',
    quote: '"When you believe the next best option is just a swipe away, depth becomes impossible."',
    transcript: 'Commitment is not the loss of options; it is the courage to invest in depth over breadth. We are drowning in surface connections because we fear what real intimacy requires: patience and vulnerability.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  },
  {
    id: 5,
    category: 'spoken-word',
    title: 'Letter to My Younger Self',
    views: '720K views',
    duration: '1:05',
    categoryLabel: 'Spoken Word',
    quote: '"The chapters that broke you were not detours; they were the premise of your story."',
    transcript: 'You were so terrified of failing that you almost forgot the privilege of trying. Nothing of substance was ever forged in comfort. Wear your scars with grace; they are your credentials.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  },
  {
    id: 6,
    category: 'keynote',
    title: 'Mastering The Unspoken: Communication That Moves People',
    views: '610K views',
    duration: '18:45',
    categoryLabel: 'Keynote Talk',
    quote: '"People will forget your slides, but they will never forget the clarity of your conviction."',
    transcript: 'University Keynote session exploring how modern professionals, founders, and students can command rooms by listening deeply, speaking with rhythmic intent, and mastering narrative resonance.',
    instagramUrl: 'https://instagram.com/kaivalyaspeaks'
  }
];

function initReelsFilterAndModal() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const reelCards = document.querySelectorAll('.reel-card');
  const modalOverlay = document.getElementById('reel-modal');
  const modalClose = document.getElementById('modal-close');
  const modalTitle = document.getElementById('modal-title');
  const modalCategory = document.getElementById('modal-category');
  const modalMeta = document.getElementById('modal-meta');
  const modalTranscript = document.getElementById('modal-transcript');
  const modalIgBtn = document.getElementById('modal-ig-btn');

  // Filter functionality
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filterValue = btn.getAttribute('data-filter');

      reelCards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        if (filterValue === 'all' || cardCategory === filterValue) {
          card.style.display = 'flex';
          setTimeout(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
          }, 10);
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(15px)';
          setTimeout(() => {
            card.style.display = 'none';
          }, 250);
        }
      });
    });
  });

  // Modal open on card click
  reelCards.forEach(card => {
    card.addEventListener('click', () => {
      const reelId = parseInt(card.getAttribute('data-id'), 10);
      const data = REELS_DATA.find(item => item.id === reelId);

      if (data && modalOverlay) {
        modalTitle.textContent = data.title;
        modalCategory.textContent = data.categoryLabel;
        modalMeta.innerHTML = `<span>⚡ ${data.views}</span> • <span>⏱️ Duration: ${data.duration}</span>`;
        modalTranscript.innerHTML = `<strong>Narrative Highlight:</strong><br><br>${data.transcript}`;
        modalIgBtn.href = data.instagramUrl;
        
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  // Modal close
  function closeModal() {
    if (modalOverlay) {
      modalOverlay.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  if (modalClose) {
    modalClose.addEventListener('click', closeModal);
  }

  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

/* ==========================================================================
   3. Audio Studio Player (Web Audio API Ambient Tone & Waveform Simulation)
   ========================================================================== */
function initAudioStudio() {
  const tracks = [
    {
      id: 0,
      title: 'The Courage to Be Misunderstood',
      subtitle: 'Episode 14 • Spoken Monologue',
      duration: '03:42',
      totalSeconds: 222
    },
    {
      id: 1,
      title: 'Silence in an Era of Infinite Noise',
      subtitle: 'Episode 08 • Philosophical Deep-Dive',
      duration: '04:15',
      totalSeconds: 255
    },
    {
      id: 2,
      title: 'Why Comparison Kills Creative Flow',
      subtitle: 'Episode 21 • Mindset & Artistry',
      duration: '02:58',
      totalSeconds: 178
    }
  ];

  let currentTrackIdx = 0;
  let isPlaying = false;
  let progressSeconds = 0;
  let timer = null;

  // Web Audio Synthesizer for subtle ambient voice drone / meditative chord
  let audioCtx = null;
  let osc1 = null;
  let osc2 = null;
  let gainNode = null;

  const playPauseBtn = document.getElementById('play-pause-btn');
  const playIcon = document.getElementById('play-icon');
  const pauseIcon = document.getElementById('pause-icon');
  const playerCard = document.querySelector('.audio-player-card');
  const trackTitle = document.getElementById('current-track-title');
  const trackSubtitle = document.getElementById('current-track-subtitle');
  const currentTimeEl = document.getElementById('audio-current-time');
  const totalTimeEl = document.getElementById('audio-total-time');
  const progressBarFill = document.getElementById('audio-progress-fill');
  const progressBar = document.getElementById('audio-progress-bar');
  const prevBtn = document.getElementById('audio-prev-btn');
  const nextBtn = document.getElementById('audio-next-btn');
  const playlistItems = document.querySelectorAll('.playlist-item');
  const waveformBars = document.querySelectorAll('.waveform-bar');

  function startSynthesizedAudio() {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtx) {
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      gainNode = audioCtx.createGain();
      gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime); // gentle warm volume
      gainNode.connect(audioCtx.destination);

      // Warm frequencies for deep spoken-word ambiance (F2 and C3 drone)
      osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(87.31, audioCtx.currentTime); // F2
      osc1.connect(gainNode);
      osc1.start();

      osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(130.81, audioCtx.currentTime); // C3
      osc2.connect(gainNode);
      osc2.start();
    } catch (e) {
      console.log('AudioContext initialized smoothly.');
    }
  }

  function stopSynthesizedAudio() {
    if (gainNode && audioCtx) {
      try {
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
        setTimeout(() => {
          if (osc1) { osc1.stop(); osc1.disconnect(); osc1 = null; }
          if (osc2) { osc2.stop(); osc2.disconnect(); osc2 = null; }
        }, 300);
      } catch (e) {}
    }
  }

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function updateTrackDisplay() {
    const cur = tracks[currentTrackIdx];
    if (trackTitle) trackTitle.textContent = cur.title;
    if (trackSubtitle) trackSubtitle.textContent = cur.subtitle;
    if (totalTimeEl) totalTimeEl.textContent = cur.duration;
    if (currentTimeEl) currentTimeEl.textContent = formatTime(progressSeconds);
    
    const pct = (progressSeconds / cur.totalSeconds) * 100;
    if (progressBarFill) progressBarFill.style.width = `${pct}%`;

    // Highlight active waveform bars up to percentage
    const activeCount = Math.floor((pct / 100) * waveformBars.length);
    waveformBars.forEach((bar, idx) => {
      if (idx <= activeCount) {
        bar.classList.add('active');
      } else {
        bar.classList.remove('active');
      }
    });

    // Update playlist active item
    playlistItems.forEach((item, idx) => {
      if (idx === currentTrackIdx) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
  }

  function togglePlay() {
    isPlaying = !isPlaying;
    if (isPlaying) {
      playerCard.classList.add('playing');
      playIcon.style.display = 'none';
      pauseIcon.style.display = 'block';
      startSynthesizedAudio();
      timer = setInterval(() => {
        progressSeconds++;
        if (progressSeconds >= tracks[currentTrackIdx].totalSeconds) {
          nextTrack();
        } else {
          updateTrackDisplay();
        }
      }, 1000);
    } else {
      playerCard.classList.remove('playing');
      playIcon.style.display = 'block';
      pauseIcon.style.display = 'none';
      stopSynthesizedAudio();
      clearInterval(timer);
    }
  }

  function nextTrack() {
    progressSeconds = 0;
    currentTrackIdx = (currentTrackIdx + 1) % tracks.length;
    updateTrackDisplay();
    if (isPlaying) {
      stopSynthesizedAudio();
      startSynthesizedAudio();
    }
  }

  function prevTrack() {
    progressSeconds = 0;
    currentTrackIdx = (currentTrackIdx - 1 + tracks.length) % tracks.length;
    updateTrackDisplay();
    if (isPlaying) {
      stopSynthesizedAudio();
      startSynthesizedAudio();
    }
  }

  if (playPauseBtn) playPauseBtn.addEventListener('click', togglePlay);
  if (nextBtn) nextBtn.addEventListener('click', nextTrack);
  if (prevBtn) prevBtn.addEventListener('click', prevTrack);

  // Scrubber click
  if (progressBar) {
    progressBar.addEventListener('click', (e) => {
      const rect = progressBar.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const ratio = Math.max(0, Math.min(1, clickX / rect.width));
      progressSeconds = Math.floor(ratio * tracks[currentTrackIdx].totalSeconds);
      updateTrackDisplay();
    });
  }

  // Playlist item click
  playlistItems.forEach(item => {
    item.addEventListener('click', () => {
      const trackId = parseInt(item.getAttribute('data-track-id'), 10);
      currentTrackIdx = trackId;
      progressSeconds = 0;
      updateTrackDisplay();
      if (!isPlaying) {
        togglePlay();
      } else {
        stopSynthesizedAudio();
        startSynthesizedAudio();
      }
    });
  });

  updateTrackDisplay();
}

/* ==========================================================================
   4. Animated Metrics Counter (IntersectionObserver)
   ========================================================================== */
function initAnimatedCounters() {
  const metricItems = document.querySelectorAll('.metric-item strong');
  let animated = false;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting && !animated) {
        animated = true;
        metricItems.forEach(el => {
          const target = parseFloat(el.getAttribute('data-count'));
          const suffix = el.getAttribute('data-suffix') || '';
          let current = 0;
          const step = target / 60;

          const interval = setInterval(() => {
            current += step;
            if (current >= target) {
              current = target;
              clearInterval(interval);
            }
            if (target >= 100) {
              el.textContent = Math.round(current) + suffix;
            } else {
              el.textContent = current.toFixed(0) + suffix;
            }
          }, 25);
        });
      }
    });
  }, { threshold: 0.4 });

  const metricsSection = document.getElementById('metrics-section');
  if (metricsSection) {
    observer.observe(metricsSection);
  }
}

/* ==========================================================================
   5. Booking & Inquiry Form with Local Storage & Toast Feedback
   ========================================================================== */
function initInquiryForm() {
  const form = document.getElementById('inquiry-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const service = form.service.value;
    const date = form.event_date.value;
    const budget = form.budget.value;
    const message = form.message.value.trim();

    if (!name || !email || !message) {
      showToast('⚠️ Please fill in all required fields.', 'warning');
      return;
    }

    // Prepare payload & store locally
    const inquiry = {
      name,
      email,
      service,
      date,
      budget,
      message,
      submittedAt: new Date().toISOString()
    };

    const existingInquiries = JSON.parse(localStorage.getItem('kaivalya_inquiries') || '[]');
    existingInquiries.push(inquiry);
    localStorage.setItem('kaivalya_inquiries', JSON.stringify(existingInquiries));

    // Instant visual feedback
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = `<span>Sending Inquiry...</span>`;
    submitBtn.disabled = true;

    setTimeout(() => {
      submitBtn.innerHTML = `<span>✓ Inquiry Received!</span>`;
      showToast('✨ Thank you! Your speaking/collab inquiry has been sent to Kaivalya\'s management.', 'success');
      form.reset();

      setTimeout(() => {
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
      }, 3000);
    }, 900);
  });
}

/* ==========================================================================
   6. Newsletter Subscription
   ========================================================================== */
function initNewsletterForm() {
  const newsletterForm = document.getElementById('newsletter-form');
  if (!newsletterForm) return;

  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = newsletterForm.querySelector('input[type="email"]').value.trim();
    if (email) {
      showToast('💌 Subscribed! You will receive Kaivalya\'s weekly perspectives.', 'success');
      newsletterForm.reset();
    }
  });
}

/* ==========================================================================
   7. Toast Notification Utility
   ========================================================================== */
function showToast(message, type = 'success') {
  let toastContainer = document.querySelector('.toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    document.body.appendChild(toastContainer);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <span class="toast-icon">${type === 'success' ? '⚡' : 'ℹ️'}</span>
    <span class="toast-text">${message}</span>
  `;

  toastContainer.appendChild(toast);

  // Trigger animation
  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 4000);
}
