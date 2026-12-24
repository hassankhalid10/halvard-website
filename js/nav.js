/*
 * The menu: turns solid once the page scrolls past the 3D stage, hides while scrolling down,
 * and opens as a panel on small screens.
 */
(() => {
  const MIN_SCROLL = 8; // px, so small jitters don't toggle the menu

  const nav = document.getElementById('nav');
  const perfumes = document.getElementById('perfumes');
  const menuButton = document.getElementById('menuButton');
  let lastY = scrollY;

  const isMenuOpen = () => nav.classList.contains('menu-open');
  const show = () => nav.classList.remove('away');

  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', open);
    menuButton.textContent = open ? 'Close' : 'Menu';
  }

  function update() {
    const y = Math.max(0, scrollY);
    nav.classList.toggle('solid', perfumes.getBoundingClientRect().top < -MIN_SCROLL);

    if (Math.abs(y - lastY) < MIN_SCROLL) return;
    const keepVisible = y < innerHeight / 2 || isMenuOpen() || nav.matches(':focus-within');
    nav.classList.toggle('away', y > lastY && !keepVisible);
    lastY = y;
  }

  menuButton.addEventListener('click', () => setMenu(!isMenuOpen()));

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    setMenu(false);
    // A mouse click shouldn't leave focus behind and pin the menu open.
    if (event.detail > 0) link.blur();
  });

  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isMenuOpen()) return;
    setMenu(false);
    menuButton.focus();
  });

  document.addEventListener('pointerdown', (event) => {
    if (isMenuOpen() && !nav.contains(event.target)) setMenu(false);
  });

  nav.addEventListener('focusin', show);
  nav.addEventListener('focusout', (event) => {
    if (isMenuOpen() && event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
  });

  // Bring the menu back when a sample is added, so the new count is seen.
  document.getElementById('vials').addEventListener('change', show);

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
