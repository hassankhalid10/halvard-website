/*
 * The perfume switcher: tabs, arrows, swipes and the text around the bottle.
 *
 * This file only keeps the state and the text. js/story.js reads `previous`,
 * `current`, `progress` and `owner` on every frame and passes them to the 3D scene.
 */
(() => {
  const { PERFUMES } = Halvard;

  const DURATION = 1400; // ms
  const CATCH_UP = 3.5; // speed when another perfume is already waiting
  const TEXT_SWAP = 0.55; // point in the switch where the new text appears
  const SWIPE = 45; // px

  const byId = (id) => document.getElementById(id);
  const section = byId('perfumes');
  const tabList = byId('perfumeTabs');
  const addButton = byId('perfumeAdd');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const switcher = {
    previous: 0,
    current: 0,
    progress: null, // 0 to 1 during a switch, otherwise null
    onStage: false, // set by js/story.js: the bottle is in place, so a switch can be seen
    onSwap: () => {},
    owner: '', // the name the visitor wants on the bottle
    select,
  };
  let chosen = 0; // what the visitor asked for last
  let shown = -1;
  let lastTime = 0;

  /* ---------- Text ---------- */

  tabList.innerHTML = PERFUMES.map(
    ({ id, name }) =>
      `<button type="button" role="tab" id="tab-${id}" aria-controls="perfumePanel">${name}</button>`,
  ).join('');
  const tabs = [...tabList.children];

  function markChoice() {
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', index === chosen);
      tab.tabIndex = index === chosen ? 0 : -1;
    });
    byId('perfumeCount').textContent = `${chosen + 1} / ${PERFUMES.length}`;
    section.style.setProperty('--index', chosen);
    addButton.dataset.add = PERFUMES[chosen].id;
    Halvard.syncSelection();
  }

  function showText(index) {
    if (index === shown) return;
    shown = index;
    const { id, name, line, story, facts, notes, background, foreground } = PERFUMES[index];
    const text = {
      perfumeName: name,
      perfumeLine: line,
      perfumeStory: story,
      factScent: facts.scent,
      factStrength: facts.strength,
      factWear: facts.wear,
      noteFirst: notes[0],
      noteHeart: notes[1],
      noteBase: notes[2],
    };
    for (const [target, value] of Object.entries(text)) byId(target).textContent = value;
    byId('perfumePanel').setAttribute('aria-labelledby', `tab-${id}`);
    section.style.setProperty('--bg', background);
    section.style.setProperty('--fg', foreground);
  }

  /* ---------- Switching ---------- */

  function finish() {
    switcher.previous = switcher.current;
    switcher.progress = null;
    if (switcher.current !== chosen) {
      start();
      return;
    }
    showText(chosen);
    section.classList.remove('leaving');
  }

  function start() {
    switcher.previous = switcher.current;
    switcher.current = chosen;

    if (!switcher.onStage || reducedMotion.matches) {
      finish();
      switcher.onSwap();
      return;
    }
    switcher.progress = 0;
    section.classList.add('leaving');
    lastTime = performance.now();
    requestAnimationFrame(step);
  }

  function step(now) {
    const speed = switcher.current === chosen ? 1 : CATCH_UP;
    const elapsed = Math.min(50, Math.max(0, now - lastTime)) * speed;
    lastTime = now;
    const before = switcher.progress;
    switcher.progress = Math.min(1, before + elapsed / DURATION);

    // Skip the text of a perfume that is only passing through.
    if (before < TEXT_SWAP && switcher.progress >= TEXT_SWAP) switcher.onSwap();
    if (switcher.progress >= TEXT_SWAP && switcher.current === chosen) {
      showText(chosen);
      section.classList.remove('leaving');
    }
    if (switcher.progress === 1 || !switcher.onStage) finish();
    else requestAnimationFrame(step);
  }

  function select(index, { announce = false } = {}) {
    if (index === chosen) return;
    chosen = index;
    markChoice();
    if (announce) byId('perfumeStatus').textContent = PERFUMES[index].name;
    if (switcher.progress === null) start();
    else section.classList.add('leaving');
  }

  const move = (by) =>
    select((chosen + by + PERFUMES.length) % PERFUMES.length, { announce: true });

  /* ---------- Controls ---------- */

  tabList.addEventListener('click', (event) => {
    const index = tabs.indexOf(event.target.closest('[role="tab"]'));
    if (index >= 0) select(index);
  });
  byId('perfumePrevious').addEventListener('click', () => move(-1));
  byId('perfumeNext').addEventListener('click', () => move(1));

  const owner = byId('owner');
  owner.addEventListener('input', () => {
    switcher.owner = owner.value.trim();
  });
  owner.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') owner.blur(); // puts the keyboard of a phone away
  });

  document.addEventListener('keydown', (event) => {
    if (event.target === owner) return; // the arrows move through the name there
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const inTabs = tabList.contains(event.target);
    const edge = { Home: 0, End: PERFUMES.length - 1 }[event.key];
    if (inTabs && edge !== undefined) {
      event.preventDefault();
      select(edge, { announce: true });
      tabs[edge].focus();
      return;
    }
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    const elsewhere = event.target !== document.body && !section.contains(event.target);
    if (elsewhere || (!inTabs && !switcher.onStage)) return;
    event.preventDefault();
    move(by);
    if (inTabs) tabs[chosen].focus();
  });

  let touch = null;
  section.addEventListener(
    'touchstart',
    ({ touches, target }) => {
      touch = touches.length === 1 && target !== owner ? { x: touches[0].clientX, y: touches[0].clientY } : null;
    },
    { passive: true },
  );
  section.addEventListener('touchend', ({ changedTouches }) => {
    if (!touch) return;
    const x = changedTouches[0].clientX - touch.x;
    const y = changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(x) > SWIPE && Math.abs(x) > Math.abs(y) * 1.5) move(x < 0 ? 1 : -1);
  });

  // Links in the story open the perfume they name.
  for (const link of document.querySelectorAll('[data-open]')) {
    link.addEventListener('click', () => {
      select(PERFUMES.findIndex(({ id }) => id === link.dataset.open));
    });
  }

  byId('perfumePrice').textContent = `50 ml bottle, ${Halvard.bottlePrice}`;
  showText(0);
  markChoice();
  Halvard.switcher = switcher;
})();
