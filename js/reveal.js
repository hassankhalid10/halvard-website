/*
 * Plays a section's entrance once, when it comes into view.
 * The styles for .waiting are in the section's own stylesheet.
 */
(() => {
  const VISIBLE = 0.4; // share of the element that must be on screen

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        if (intersectionRatio < VISIBLE) continue;
        target.classList.remove('waiting');
        observer.unobserve(target);
      }
    },
    { threshold: VISIBLE },
  );

  for (const element of document.querySelectorAll('[data-reveal]')) {
    element.classList.add('waiting');
    observer.observe(element);
  }

  // Keyboard users reach a control before it scrolls into view.
  document.addEventListener('focusin', ({ target }) => {
    target.closest('.waiting')?.classList.remove('waiting');
  });
})();
