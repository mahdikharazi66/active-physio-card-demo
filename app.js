(() => {
  "use strict";

  const scene = document.querySelector("[data-card-scene]");
  if (!scene) return;

  const deck = scene.querySelector("[data-card-deck]");
  const cards = Array.from(scene.querySelectorAll("[data-card]"));
  const planes = Array.from(scene.querySelectorAll("[data-card-plane]"));
  const status = scene.querySelector("[data-card-status]");
  const progressBar = scene.querySelector("[data-card-progress]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!deck || cards.length === 0 || cards.length !== planes.length || reducedMotion.matches) {
    scene.dataset.motion = "reduced";
    return;
  }

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const cardNumbers = ["۰۱", "۰۲", "۰۳"];
  const hingeStart = 0.12;
  const verticalTravel = 1.5;
  let frame = 0;
  let activeIndex = -1;
  let travelDistance = 0;

  const viewportHeight = () => window.visualViewport?.height ?? window.innerHeight;

  const measureTravel = () => {
    const height = viewportHeight();
    const mobile = window.innerWidth <= 760;
    const designHeight = mobile
      ? height < 690
        ? Math.max(height - 86, 1)
        : Math.min(680, Math.max(500, height * 0.76))
      : Math.min(690, Math.max(500, height * 0.72));
    const computedHeight = Number.parseFloat(window.getComputedStyle(deck).height);

    travelDistance = Math.max(
      deck.clientHeight,
      Number.isFinite(computedHeight) ? computedHeight : 0,
      designHeight,
    );
  };

  const render = () => {
    frame = 0;
    const sceneRect = scene.getBoundingClientRect();
    const scrollDistance = Math.max(scene.offsetHeight - viewportHeight(), 1);
    const progress = clamp(-sceneRect.top / scrollDistance);
    const timelinePosition = progress * cards.length;

    cards.forEach((card, index) => {
      const localProgress = clamp(timelinePosition - index);
      const hingeProgress = clamp((localProgress - hingeStart) / (1 - hingeStart));
      const y = -travelDistance * verticalTravel * localProgress;
      const rotation = Math.max(0.01, 130 * hingeProgress);

      card.style.transform = `translate3d(0, ${y.toFixed(3)}px, 0)`;
      planes[index].style.transform = `rotateX(${rotation.toFixed(3)}deg)`;
    });

    const nextActiveIndex = Math.min(
      cards.length - 1,
      Math.max(0, Math.floor(timelinePosition + 0.0001)),
    );

    if (nextActiveIndex !== activeIndex) {
      activeIndex = nextActiveIndex;
      cards.forEach((card, index) => {
        const isActive = index === activeIndex;
        card.dataset.active = isActive ? "true" : "false";
        card.inert = !isActive;
      });
      if (status) status.textContent = cardNumbers[activeIndex] ?? cardNumbers[0];
    }

    if (progressBar) progressBar.style.transform = `scaleY(${progress.toFixed(5)})`;
  };

  const scheduleRender = () => {
    if (!frame) frame = window.requestAnimationFrame(render);
  };

  const handleResize = () => {
    measureTravel();
    scheduleRender();
  };

  scene.dataset.ready = "true";
  measureTravel();
  render();

  window.addEventListener("scroll", scheduleRender, { passive: true });
  window.addEventListener("resize", handleResize);
  window.visualViewport?.addEventListener("resize", handleResize);
  window.addEventListener("pageshow", handleResize);

  document.querySelector("[data-back-to-top]")?.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
  });
})();
