/*
 * The scrolling story at the top of the page.
 *
 * This script moves the text panels, then tries to load the 3D scene. If a script
 * fails to load or WebGL is unavailable, the page keeps the still bottle and the
 * same text.
 *
 * Everything is a classic script, not a module, so that 3D also works when
 * index.html is opened straight from disk.
 */
(() => {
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
      level: -0.1,
      glow: 0.2,
    },
    {
      title: '1 AM',
      background: '#09090a',
      word: '#a98a50',
      liquid: '#cf7420',
      ink: '#f1ebdf',
      level: -0.52,
      glow: 0.3,
    },
  ];
  const LAST_ROOM = ROOMS.length - 1;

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
  const word = stage.querySelector('.word');
  const panels = [...stage.querySelectorAll('.panel')];

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const smoothstep = (value, start, end) => {
    const t = clamp01((value - start) / (end - start));
    return t * t * (3 - 2 * t);
  };

  /** Scroll position within the story, from 0 (first room) to 3 (last room). */
  function readScroll() {
    const { top, height } = story.getBoundingClientRect();
    return clamp01(-top / (height - innerHeight)) * LAST_ROOM;
  }

  let paintedRoom = -1;

  /**
   * Fades the text panels for a story position.
   * With `flat` set it also paints the page, which the 3D backdrop does otherwise.
   * Returns the room being left and the progress (0 to 1) towards the next one.
   */
  function updateRooms(position, flat = false) {
    const from = Math.min(LAST_ROOM - 1, Math.floor(position));
    const to = from + 1;
    const progress = smoothstep(position - from, 0.22, 0.78);

    panels.forEach((panel, index) => {
      let opacity = 0;
      if (index === from) opacity = 1 - smoothstep(progress, 0.3, 0.55);
      if (index === to) opacity = smoothstep(progress, 0.8, 1);
      panel.style.opacity = opacity;
      panel.style.visibility = opacity > 0.02 ? 'visible' : 'hidden';
    });

    const room = progress > 0.5 ? to : from;
    if (flat && room !== paintedRoom) {
      paintedRoom = room;
      stage.style.background = ROOMS[room].background;
      word.style.color = ROOMS[room].word;
    }

    return { from, to, progress };
  }

  const updateFlat = () => updateRooms(readScroll(), true);

  /** Shows the still bottle and drives the story from scroll events alone. */
  function startFlatMode() {
    stage.classList.remove('on');
    addEventListener('scroll', updateFlat, { passive: true });
    addEventListener('resize', updateFlat);
    updateFlat();
  }

  function stopFlatMode() {
    removeEventListener('scroll', updateFlat);
    removeEventListener('resize', updateFlat);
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
    await pageLoaded();
    window.HalvardScene = {}; // shared by the scene scripts
    await loadScript('vendor/three.js');
    await Promise.all(SCENE_SCRIPTS.map(loadScript));
    await window.HalvardScene.createScene({
      stage,
      canvas: document.getElementById('gl'),
      rooms: ROOMS,
      readScroll,
      updateRooms,
      onContextLost: startFlatMode,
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
