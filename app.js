(() => {
  "use strict";

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smoothStep = (value) => value * value * (3 - 2 * value);

  function initMenu() {
    const trigger = document.querySelector('.menu-trigger');
    const overlay = document.querySelector('.menu-overlay');
    const closeButton = document.querySelector('.menu-close');
    if (!trigger || !overlay || !closeButton) return;

    const focusable = Array.from(overlay.querySelectorAll('a, button'));
    const setOpen = (open, restoreFocus = false) => {
      overlay.dataset.state = open ? 'open' : 'closed';
      overlay.setAttribute('aria-hidden', open ? 'false' : 'true');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      focusable.forEach((el) => el.tabIndex = open ? 0 : -1);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) requestAnimationFrame(() => closeButton.focus());
      else if (restoreFocus) requestAnimationFrame(() => trigger.focus());
    };

    trigger.addEventListener('click', () => setOpen(true));
    closeButton.addEventListener('click', () => setOpen(false, true));
    overlay.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setOpen(false)));
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && overlay.dataset.state === 'open') setOpen(false, true);
    });
    const desktopQuery = window.matchMedia('(min-width: 761px)');
    const onDesktop = (event) => { if (event.matches) setOpen(false); };
    desktopQuery.addEventListener?.('change', onDesktop);
  }

  function initReveal() {
    const root = document.documentElement;
    const mobileMotion = window.matchMedia('(max-width: 760px)').matches;
    const selector = mobileMotion ? '[data-reveal], [data-mobile-reveal]' : '[data-reveal]';
    const items = Array.from(document.querySelectorAll(selector));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('motion-ready');
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {
      threshold: mobileMotion ? 0.22 : 0.14,
      rootMargin: mobileMotion ? '0px 0px -12% 0px' : '0px 0px -7% 0px'
    });
    items.forEach((item) => observer.observe(item));
  }

  function initBenefitStripMotion() {
    const strip = document.querySelector('[data-benefit-strip]');
    if (!strip) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    strip.classList.add('motion-benefits-ready');

    const showWithoutMotion = () => {
      strip.classList.remove('is-animating');
      strip.classList.add('is-visible');
    };

    if (reduced.matches || !('IntersectionObserver' in window)) {
      showWithoutMotion();
      return;
    }

    let armed = true;
    let replayFrame = 0;

    const replay = () => {
      cancelAnimationFrame(replayFrame);
      strip.classList.remove('is-visible', 'is-animating');
      // Two animation frames guarantee a fresh animation timeline after reset.
      replayFrame = requestAnimationFrame(() => {
        replayFrame = requestAnimationFrame(() => {
          strip.classList.add('is-animating');
        });
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const visibleEnough = entry.isIntersecting && entry.intersectionRatio >= 0.28;
        const fullyLeftTriggerZone = !entry.isIntersecting || entry.intersectionRatio <= 0.06;

        if (visibleEnough && armed) {
          armed = false;
          replay();
          return;
        }

        if (fullyLeftTriggerZone) {
          armed = true;
          cancelAnimationFrame(replayFrame);
          strip.classList.remove('is-animating', 'is-visible');
        }
      });
    }, {
      threshold: [0, 0.06, 0.28, 0.6],
      rootMargin: '0px 0px -4% 0px'
    });

    observer.observe(strip);

    reduced.addEventListener?.('change', (event) => {
      if (event.matches) {
        observer.disconnect();
        showWithoutMotion();
      }
    });
  }

  function initHeroCinematic() {
    const hero = document.querySelector('.hero');
    const photo = hero?.querySelector('.hero-photo');
    const frame = photo?.querySelector('.photo-frame');
    if (!hero || !photo || !frame) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileView = window.matchMedia('(max-width: 760px)');
    let animationFrame = 0, heroTop = 0, travelRange = 1, targetPhotoX = 0, targetPhotoY = 0;
    let targetPhotoScale = 1, initialCurve = 82, imageParallaxDistance = -30, previousProgress = -1;
    let measuredViewportWidth = window.innerWidth, stableMobileViewportHeight = window.innerHeight;

    const properties = ['--cinematic-progress','--cinematic-copy-y','--cinematic-copy-opacity','--cinematic-photo-x','--cinematic-photo-y','--cinematic-photo-scale','--cinematic-image-y','--cinematic-image-scale','--cinematic-image-saturation','--cinematic-image-contrast','--cinematic-image-brightness','--cinematic-cue-opacity','--cinematic-shape-one-lift','--cinematic-shape-two-lift','--cinematic-shape-one-opacity','--cinematic-shape-two-opacity','--cinematic-veil-opacity','--cinematic-edge-progress','--hero-frame-curve'];
    const clear = () => {
      hero.classList.remove('is-cinematic', 'is-cinematic-measuring');
      properties.forEach((p) => hero.style.removeProperty(p));
    };
    const render = () => {
      animationFrame = 0;
      if (reducedMotion.matches) { clear(); return; }
      const raw = clamp((window.scrollY - heroTop) / travelRange);
      const progress = raw >= 0.998 ? 1 : smoothStep(raw);
      const lower = clamp((progress - 0.08) / 0.92);
      if (Math.abs(progress - previousProgress) < 0.0005) return;
      previousProgress = progress;
      const set = (p, v) => hero.style.setProperty(p, v);
      set('--cinematic-progress', progress.toFixed(4));
      set('--cinematic-copy-y', `${(-82 * progress).toFixed(2)}px`);
      set('--cinematic-copy-opacity', Math.max(0.08, 1 - progress * 1.04).toFixed(4));
      set('--cinematic-photo-x', `${(targetPhotoX * progress).toFixed(2)}px`);
      set('--cinematic-photo-y', `${(targetPhotoY * progress).toFixed(2)}px`);
      set('--cinematic-photo-scale', (1 + (targetPhotoScale - 1) * progress).toFixed(4));
      set('--cinematic-image-y', `${(imageParallaxDistance * progress).toFixed(2)}px`);
      set('--cinematic-image-scale', (1 + progress * 0.045).toFixed(4));
      set('--cinematic-image-saturation', (1 + progress * 0.14).toFixed(4));
      set('--cinematic-image-contrast', (1 + progress * 0.06).toFixed(4));
      set('--cinematic-image-brightness', (1 + progress * 0.035).toFixed(4));
      set('--cinematic-cue-opacity', Math.max(0, 1 - progress * 2.4).toFixed(4));
      set('--cinematic-shape-one-lift', `${(-76 * progress).toFixed(2)}px`);
      set('--cinematic-shape-two-lift', `${(-126 * lower).toFixed(2)}px`);
      set('--cinematic-shape-one-opacity', Math.max(0, 1 - progress * 1.55).toFixed(4));
      set('--cinematic-shape-two-opacity', Math.max(0, 1 - lower * 1.42).toFixed(4));
      set('--cinematic-veil-opacity', Math.max(0.025, 0.16 - progress * 0.135).toFixed(4));
      set('--cinematic-edge-progress', clamp(progress * 1.45).toFixed(4));
      set('--hero-frame-curve', `${(initialCurve * (1 - progress)).toFixed(2)}px`);
    };
    const schedule = () => { if (!animationFrame) animationFrame = requestAnimationFrame(render); };
    const measure = () => {
      if (reducedMotion.matches) { clear(); return; }
      hero.classList.add('is-cinematic', 'is-cinematic-measuring');
      const heroRect = hero.getBoundingClientRect();
      const frameRect = frame.getBoundingClientRect();
      const frameWidth = Math.max(frame.offsetWidth, 1);
      const frameHeight = Math.max(frame.offsetHeight, 1);
      const mobile = mobileView.matches;
      heroTop = window.scrollY + heroRect.top;
      travelRange = mobile ? Math.min(Math.max(heroRect.height * 0.27, 290), 350) : Math.min(Math.max(heroRect.height * 0.34, 360), 430);
      initialCurve = mobile ? 58 : 82;
      imageParallaxDistance = mobile ? -14 : -30;
      if (mobile) {
        const frameCenterX = frameRect.left + frameRect.width / 2;
        const widthScale = (window.innerWidth - 16) / frameWidth;
        const heightScale = (stableMobileViewportHeight * 0.8) / frameHeight;
        targetPhotoX = window.innerWidth / 2 - frameCenterX;
        targetPhotoY = -20;
        targetPhotoScale = clamp(Math.max(widthScale, heightScale), 1.2, 1.68);
      } else {
        const frameCenterX = frameRect.left + frameRect.width / 2;
        const frameCenterDocumentY = window.scrollY + frameRect.top + frameRect.height / 2;
        const targetCenterDocumentY = heroTop + travelRange + window.innerHeight * 0.46;
        targetPhotoX = window.innerWidth / 2 - frameCenterX;
        targetPhotoY = targetCenterDocumentY - frameCenterDocumentY;
        targetPhotoScale = clamp((window.innerWidth - 24) / frameWidth, 1.9, 3.4);
      }
      hero.classList.remove('is-cinematic-measuring');
      previousProgress = -1;
      render();
    };
    const onResize = () => {
      const nextWidth = window.innerWidth;
      const widthChanged = Math.abs(nextWidth - measuredViewportWidth) > 2;
      if (mobileView.matches && !widthChanged) { schedule(); return; }
      measuredViewportWidth = nextWidth;
      stableMobileViewportHeight = window.innerHeight;
      measure();
    };
    const onViewChange = () => { measuredViewportWidth = window.innerWidth; stableMobileViewportHeight = window.innerHeight; measure(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    reducedMotion.addEventListener?.('change', measure);
    mobileView.addEventListener?.('change', onViewChange);
    hero.classList.add('is-cinematic');
    animationFrame = requestAnimationFrame(measure);
  }

  function initServiceDeck() {
    const scene = document.querySelector('.scene');
    if (!scene) return;
    const deck = scene.querySelector('[data-service-deck]');
    const cards = Array.from(scene.querySelectorAll('[data-service-card]'));
    const planes = Array.from(scene.querySelectorAll('[data-service-plane]'));
    const status = scene.querySelector('[data-service-status]');
    const progressBar = scene.querySelector('[data-service-progress]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!deck || cards.length === 0 || cards.length !== planes.length || reduced.matches) {
      scene.dataset.motion = 'reduced';
      return;
    }
    let frame = 0, activeIndex = -1, travelDistance = 0;
    const numbers = cards.map((card) => card.querySelector('.media > span')?.textContent || '');
    const measureTravel = () => {
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const mobile = window.innerWidth <= 760;
      const designHeight = mobile ? (vh < 690 ? Math.max(vh - 86, 1) : Math.min(680, Math.max(500, vh * 0.76))) : Math.min(690, Math.max(500, vh * 0.72));
      const computed = Number.parseFloat(getComputedStyle(deck).height);
      travelDistance = Math.max(deck.clientHeight, Number.isFinite(computed) ? computed : 0, designHeight);
    };
    const render = () => {
      frame = 0;
      const vh = window.visualViewport?.height ?? window.innerHeight;
      const rect = scene.getBoundingClientRect();
      const scrollDistance = Math.max(scene.offsetHeight - vh, 1);
      const progress = clamp(-rect.top / scrollDistance);
      const timeline = progress * cards.length;
      cards.forEach((card, index) => {
        const local = clamp(timeline - index);
        const hinge = clamp((local - 0.12) / (1 - 0.12));
        const y = -travelDistance * 1.5 * local;
        const rotation = Math.max(0.01, 130 * hinge);
        card.style.transform = `translate3d(0, ${y.toFixed(3)}px, 0)`;
        planes[index].style.transform = `rotateX(${rotation.toFixed(3)}deg)`;
      });
      const nextActive = Math.min(cards.length - 1, Math.max(0, Math.floor(timeline + 0.0001)));
      if (nextActive !== activeIndex) {
        activeIndex = nextActive;
        cards.forEach((card, index) => {
          const active = index === activeIndex;
          if ('inert' in card) card.inert = !active;
          card.dataset.active = active ? 'true' : 'false';
        });
        if (status) status.textContent = numbers[activeIndex] || numbers[0];
      }
      if (progressBar) progressBar.style.transform = `scaleY(${progress.toFixed(5)})`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    const onResize = () => { measureTravel(); schedule(); };
    scene.dataset.ready = 'true';
    measureTravel();
    render();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMenu();
    initReveal();
    initBenefitStripMotion();
    initHeroCinematic();
    initServiceDeck();
  });
})();
