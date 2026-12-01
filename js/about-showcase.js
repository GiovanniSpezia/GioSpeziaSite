(() => {
  const section = document.getElementById("about");
  const scene = section?.querySelector("[data-about-scene]");
  const portrait = section?.querySelector("[data-about-portrait]");
  if (!section || !scene || !portrait) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasPointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    section.classList.add("about-in-view");
  } else {
    document.body.classList.add("about-motion-ready");
    const reveal = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        section.classList.add("about-in-view");
        observer.unobserve(section);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
    reveal.observe(section);
  }

  let scrollFrame = 0;
  const updateScrollProgress = () => {
    const rect = section.getBoundingClientRect();
    const travel = window.innerHeight + rect.height;
    const progress = travel > 0 ? Math.max(0, Math.min(1, (window.innerHeight - rect.top) / travel)) : 0;
    scene.style.setProperty("--about-scroll-progress", progress.toFixed(3));
    scrollFrame = 0;
  };
  const requestScrollProgress = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(updateScrollProgress);
  };
  window.addEventListener("scroll", requestScrollProgress, { passive: true });
  window.addEventListener("resize", requestScrollProgress, { passive: true });
  requestScrollProgress();

  if (!hasPointer || reducedMotion) return;

  const resetPointer = () => {
    scene.classList.remove("about-pointer-active");
    scene.style.setProperty("--about-pointer-x", "50%");
    scene.style.setProperty("--about-pointer-y", "48%");
    portrait.style.setProperty("--about-tilt-x", "0deg");
    portrait.style.setProperty("--about-tilt-y", "0deg");
  };

  scene.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    const sceneRect = scene.getBoundingClientRect();
    const portraitRect = portrait.getBoundingClientRect();
    const x = event.clientX - sceneRect.left;
    const y = event.clientY - sceneRect.top;
    const portraitX = event.clientX - portraitRect.left;
    const portraitY = event.clientY - portraitRect.top;
    const nx = Math.max(0, Math.min(1, portraitX / portraitRect.width));
    const ny = Math.max(0, Math.min(1, portraitY / portraitRect.height));

    scene.classList.add("about-pointer-active");
    scene.style.setProperty("--about-pointer-x", `${(x / sceneRect.width * 100).toFixed(2)}%`);
    scene.style.setProperty("--about-pointer-y", `${(y / sceneRect.height * 100).toFixed(2)}%`);

    if (portrait.contains(event.target)) {
      portrait.style.setProperty("--about-tilt-x", `${((nx - 0.5) * 5).toFixed(2)}deg`);
      portrait.style.setProperty("--about-tilt-y", `${((0.5 - ny) * 4).toFixed(2)}deg`);
    } else {
      portrait.style.setProperty("--about-tilt-x", "0deg");
      portrait.style.setProperty("--about-tilt-y", "0deg");
    }
  }, { passive: true });

  scene.addEventListener("pointerleave", resetPointer, { passive: true });
  portrait.addEventListener("pointerleave", () => {
    portrait.style.setProperty("--about-tilt-x", "0deg");
    portrait.style.setProperty("--about-tilt-y", "0deg");
  }, { passive: true });
})();
