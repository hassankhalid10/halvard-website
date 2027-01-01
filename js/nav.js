/*
 * The menu: always on screen. It gets a soft shade once the page scrolls, turns solid past
 * the 3D stage, and opens as a panel on small screens.
 */
(() => {
  const MIN_SCROLL = 8; // px

  const nav = document.getElementById('nav');
  const perfumes = document.getElementById('perfumes');
  const menuButton = document.getElementById('menuButton');

  const isMenuOpen = () => nav.classList.contains('menu-open');

  function setMenu(open) {
    nav.classList.toggle('menu-open', open);
    menuButton.setAttribute('aria-expanded', open);
    menuButton.textContent = open ? 'Close' : 'Menu';
  }

  function update() {
    nav.classList.toggle('scrolled', scrollY > MIN_SCROLL);
    nav.classList.toggle('solid', perfumes.getBoundingClientRect().top < -MIN_SCROLL);
  }

  menuButton.addEventListener('click', () => setMenu(!isMenuOpen()));

  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    setMenu(false);
  });

  nav.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isMenuOpen()) return;
    setMenu(false);
    menuButton.focus();
  });

  document.addEventListener('pointerdown', (event) => {
    if (isMenuOpen() && !nav.contains(event.target)) setMenu(false);
  });

  nav.addEventListener('focusout', (event) => {
    if (isMenuOpen() && event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
  });

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
