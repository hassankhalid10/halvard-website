/*
 * The stage at the top of the page: the scrolling story, then the perfumes.
 *
 * This script moves the text panels, then tries to load the 3D scene. If a script
 * fails to load or WebGL is unavailable, the page keeps the still bottle and the
 * same text.
 *
 * Everything is a classic script, not a module, so that 3D also works when
 * index.html is opened straight from disk.
 */
(() => {
  const { PERFUMES, smoothstep, switcher } = Halvard;

  // How the bottle is made during the story. Each perfume has its own version.
  const STORY_BOTTLE = {
    glass: '#ffffff',
    cap: '#8f9698',
    ring: '#c99a48',
    light: '#ffffff',
    lightPower: 2.2,
    reflections: 1,
  };

  // One room per hour. `level` is the liquid height in the bottle, from -1 to 1.
  const ROOMS = [
    {
      title: 'HALVARD',
      background: '#15181a',
      word: '#cfc6b6',
      liquid: '#e79a35',
      ink: '#f1ebdf',
      level: 0.56,
      glow: 0.24,
    },
    {
      title: '6 PM',
      background: '#17352c',
      word: '#b4bfa9',
      liquid: '#c3b53c',
      ink: '#f1ebdf',
      level: 0.34,
      glow: 0.16,
    },
    {
      title: '9 PM',
      background: '#6e3318',
      word: '#ecd3b1',
      liquid: '#f08a2a',
      ink: '#fbf1e2',
      level: -0.04,
      glow: 0.2,
    },
    {
      title: '1 AM',
      background: '#09090a',
      word: '#a98a50',
      liquid: '#cf7420',
      ink: '#f1ebdf',
      level: -0.6,
      glow: 0.3,
    },
  ];
  const LAST_ROOM = ROOMS.length - 1;

  // Every look the stage can have: the rooms of the story, then the perfumes.
  const LOOKS = [
    ...ROOMS.map((room) => ({ ...STORY_BOTTLE, ...room })),
    ...PERFUMES.map(({ name, background, look }) => ({
      ...look,
      title: name.toUpperCase(),
      label: name,
      background,
      level: ROOMS[0].level,
    })),
  ];
  const FIRST_PERFUME = ROOMS.length;

  // Loaded in this order, after Three.js: each file uses the ones before it.
  const SCENE_SCRIPTS = [
    'js/scene/view.js',
    'js/scene/studio.js',
    'js/scene/backdrop.js',
    'js/scene/bottle-geometry.js',
    'js/scene/bottle.js',
    'js/scene/ingredients.js',
    'js/scene/index.js',
  ];

  const story = document.getElementById('story');
  const stage = document.getElementById('stage');
  const perfumes = document.getElementById('perfumes');
  const word = document.getElementById('word');
  const still = stage.querySelector('.still');
  const panels = [...stage.querySelectorAll('.panel')];

  /** Scroll position: 0 to 3 for the rooms of the story, 4 when the perfumes are in place. */
  function readScroll() {
    const start = story.getBoundingClientRect().top;
    const distance = perfumes.getBoundingClientRect().top - start;
    return Math.min(1, Math.max(0, -start / distance)) * ROOMS.length;
  }

  let paintedLook = -1;
  let emptyBottle = null; // the same bottle without perfume, loaded when it is first needed

  /**
   * Drains the still bottle: below the level it shows the full picture, above it the
   * empty one. The numbers are the height of the liquid in the picture, in percent.
   */
  function pourStill(level) {
    const cut = 41 + (ROOMS[0].level - level) * 31.2;
    const isFull = level === ROOMS[0].level;
    if (!emptyBottle) {
      if (isFull) return;
      emptyBottle = new Image(still.width, still.height);
      emptyBottle.className = 'still empty';
      emptyBottle.alt = '';
      emptyBottle.src = 'images/bottle-empty.webp';
      still.after(emptyBottle);
    }
    emptyBottle.hidden = isFull;
    emptyBottle.style.clipPath = `inset(0 0 ${100 - cut}% 0)`;
    still.style.clipPath = isFull ? '' : `inset(${cut}% 0 0 0)`;
  }

  /** Without 3D, the page itself shows the look: background, word and still bottle. */
  function paintLook(index) {
    if (index === paintedLook) return;
    paintedLook = index;
    const look = LOOKS[index];
    const perfume = PERFUMES[index - FIRST_PERFUME];

    stage.style.background = look.background;
    word.style.color = look.word;
    word.classList.toggle('name', index === 0);
    if (word.textContent !== look.title) {
      word.textContent = look.title;
      const context = document.createElement('canvas').getContext('2d');
      context.font = '100px Marcellus, Optima, Georgia, serif';
      word.style.setProperty('--ems', context.measureText(look.title).width / 100);
    }
    const source = `images/${perfume ? perfume.image : 'bottle'}.webp`;
    if (still.getAttribute('src') !== source) still.src = source;
    pourStill(look.level);
  }

  /**
   * Fades the text for a stage position and works out what the bottle is doing.
   * With `flat` set it also paints the page, which the 3D scene does otherwise.
   *
   * Returns the look being left, the look being entered and the progress (0 to 1)
   * between them. `switching` is true when that is a change of perfume.
   */
  function updateRooms(position, flat = false) {
    const from = Math.min(LAST_ROOM, Math.floor(position));
    const progress = smoothstep(position - from, 0.22, 0.78);
    const isLast = from === LAST_ROOM;
    const to = isLast ? FIRST_PERFUME + switcher.current : from + 1;

    panels.forEach((panel, index) => {
      let opacity = 0;
      if (index === from) opacity = 1 - smoothstep(progress, 0.3, 0.55);
      if (index === from + 1) opacity = smoothstep(progress, 0.8, 1);
      panel.style.opacity = opacity;
      panel.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
    });

    const arrived = isLast ? smoothstep(progress, 0.7, 1) : 0;
    perfumes.style.setProperty('--arrived', arrived);
    perfumes.style.pointerEvents = arrived > 0.5 ? '' : 'none';
    switcher.onStage = isLast && progress === 1;

    if (flat) paintLook(progress > 0.5 ? to : from);

    if (switcher.onStage && switcher.progress !== null) {
      return {
        from: FIRST_PERFUME + switcher.previous,
        to,
        progress: switcher.progress,
        switching: true,
      };
    }
    return { from, to, progress, switching: false };
  }

  const updateFlat = () => updateRooms(readScroll(), true);

  /** Shows the still bottle and drives the story from scroll events alone. */
  function startFlatMode() {
    stage.classList.remove('on');
    addEventListener('scroll', updateFlat, { passive: true });
    addEventListener('resize', updateFlat);
    switcher.onSwap = updateFlat;
    updateFlat();
  }

  function stopFlatMode() {
    removeEventListener('scroll', updateFlat);
    removeEventListener('resize', updateFlat);
    switcher.onSwap = () => {};
  }

  /**
   * Resolves when the opening has played (the animations are in story.css). Heavy 3D work
   * waits for it, so the light moves smoothly. Scrolling ends the opening at once.
   */
  function openingPlayed() {
    const animations = stage
      .getAnimations({ subtree: true })
      .filter((animation) => animation.effect.getComputedTiming().endTime !== Infinity);
    const skip = () => {
      if (readScroll() > 0.02) animations.forEach((animation) => animation.finish());
    };
    addEventListener('scroll', skip, { passive: true });
    skip();
    return Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      removeEventListener('scroll', skip);
    });
  }

  /** Resolves once the page itself has loaded, so 3D never delays it. */
  const pageLoaded = () =>
    new Promise((resolve) => {
      if (document.readyState === 'complete') resolve();
      else addEventListener('load', resolve, { once: true });
    });

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = false; // download together, run in order
      script.onload = resolve;
      script.onerror = () => reject(new Error(`${src} did not load`));
      document.head.append(script);
    });
  }

  async function startScene() {
    const opening = openingPlayed();
    await pageLoaded();
    window.HalvardScene = {}; // shared by the scene scripts
    await loadScript('vendor/three.js');
    await Promise.all(SCENE_SCRIPTS.map(loadScript));
    await opening;
    await window.HalvardScene.createScene({
      stage,
      canvas: document.getElementById('gl'),
      looks: LOOKS,
      firstPerfume: FIRST_PERFUME,
      readScroll,
      updateRooms,
      readOwner: () => switcher.owner,
      onContextLost() {
        paintedLook = -1;
        startFlatMode();
      },
    });
    stopFlatMode();
    stage.classList.add('on');
  }

  panels.forEach((panel, index) => {
    panel.style.color = ROOMS[index].ink;
  });

  // The story works from the start; 3D takes over when it is ready.
  startFlatMode();
  startScene().catch((error) => {
    console.warn('3D is off, showing the still bottle.', error);
  });
})();
