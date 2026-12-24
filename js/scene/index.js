/*
 * The 3D story: camera, sizing and the render loop.
 * Everything visible is built in the neighbouring modules.
 */
(() => {
  const {
    createBackdrop,
    createBottle,
    createIngredients,
    addStudioLighting,
    CAMERA_DISTANCE,
    FIELD_OF_VIEW,
    halfHeightAt,
  } = HalvardScene;
  const { clamp, lerp } = THREE.MathUtils;

  const SMALL_SCREEN = 900; // px, matches the breakpoint in story.css
  const FONT_TIMEOUT = 2500; // ms
  const FIRST_FRAME = 0.016; // seconds
  const MAX_FRAME = 0.05; // seconds

  // Bottle placement per room. x and y are fractions of the visible half-width and half-height.
  const PLACEMENTS = [
    { x: 0, y: -0.04, tilt: 0, scale: 1.06 },
    { x: 0.5, y: -0.1, tilt: 0.09, scale: 1 },
    { x: -0.46, y: -0.08, tilt: -0.08, scale: 1 },
    { x: 0.44, y: -0.1, tilt: 0.1, scale: 0.98 },
  ];
  const SMALL_PLACEMENTS = [
    { x: 0, y: 0.13, tilt: 0, scale: 1.08 },
    { x: 0.2, y: 0.06, tilt: 0.1, scale: 1.12 },
    { x: -0.16, y: 0.06, tilt: -0.1, scale: 1.12 },
    { x: 0.18, y: 0.06, tilt: 0.08, scale: 1.12 },
  ];

  /** Moves a value towards its target at a speed that doesn't depend on frame rate. */
  const ease = (value, target, speed, delta) => lerp(value, target, 1 - Math.exp(-delta * speed));

  /** Waits for the fonts that are drawn into textures, up to a time limit. */
  function loadFonts() {
    const fonts = [
      document.fonts.load('200px "Marcellus"'),
      document.fonts.load('500 40px "Instrument Sans"'),
    ];
    const timeout = new Promise((resolve) => setTimeout(resolve, FONT_TIMEOUT));
    return Promise.race([Promise.all(fonts), timeout]);
  }

  /** Lets the page respond to input and paint between two pieces of work. */
  const pause = () => new Promise((resolve) => setTimeout(resolve));

  /**
   * Compiles every shader in the background. Drawing without this step freezes the
   * page for a second or more, because the browser then has to wait for each one.
   * The glass draws the scene to a texture first, which needs its own set.
   */
  async function prepareShaders(renderer, scene, camera) {
    const target = new THREE.WebGLRenderTarget(4, 4);
    renderer.setRenderTarget(target);
    await renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await renderer.compileAsync(scene, camera);
    target.dispose();
  }

  async function createScene({ stage, canvas, rooms, readScroll, updateRooms, onContextLost }) {
    await loadFonts();

    const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.transmissionResolutionScale = 0.8;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 40);
    camera.position.z = CAMERA_DISTANCE;

    await pause();
    addStudioLighting(renderer, scene);
    await pause();
    const backdrop = createBackdrop(rooms);
    const bottle = createBottle(rooms);
    await pause();
    const ingredients = createIngredients();
    scene.add(backdrop.mesh, bottle.group, ...ingredients.objects);

    /* ---------- Sizing ---------- */

    const view = { width: 0, height: 0, small: false };

    function resize() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === view.width && Math.abs(height - view.height) < 1) return;

      view.width = width;
      view.height = height;
      view.small = width <= SMALL_SCREEN;

      const pixelRatio = Math.min(devicePixelRatio || 1, view.small ? 2 : 1.75);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      backdrop.resize(view, pixelRatio);
    }

    /* ---------- Pointer parallax ---------- */

    const pointer = { x: 0, y: 0 };
    const parallax = { x: 0, y: 0 };

    stage.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointer.x = (event.clientX / view.width) * 2 - 1;
      pointer.y = (event.clientY / view.height) * 2 - 1;
    });

    /* ---------- Drawing ---------- */

    let position = readScroll();
    let slosh = 0;
    let startTime; // the idle motion starts from rest, in line with the still bottle

    /** Moves the bottle for a transition and returns where it ended up. */
    function placeBottle({ from, to, progress }, { time, still, halfWidth, halfHeight }) {
      const placements = view.small ? SMALL_PLACEMENTS : PLACEMENTS;
      const between = (key) => lerp(placements[from][key], placements[to][key], progress);

      const fit = view.small
        ? Math.min(0.7, camera.aspect * 1.08)
        : Math.min(0.94, camera.aspect * 0.7);
      const scale = fit * between('scale');
      const side = between('x');
      const bob = still ? 0 : Math.sin(time * 0.8) * 0.035;
      const sway = still ? 0 : Math.sin(time * 0.55) * 0.018;
      const turn = still ? 0 : Math.sin(progress * Math.PI) * 0.55;

      const x = side * halfWidth;
      const y = between('y') * halfHeight - 0.27 * scale + bob;
      const tilt = between('tilt') + sway;

      bottle.group.scale.setScalar(scale);
      bottle.group.position.set(x, y, 0);
      bottle.group.rotation.set(
        0.05 + parallax.y * 0.09,
        parallax.x * 0.24 - side * 0.32 + turn,
        tilt,
      );
      return { x, y, scale, tilt };
    }

    function drawFrame(now, delta) {
      const still = reducedMotion.matches;
      startTime ??= now;
      const time = still ? 0 : (now - startTime) / 1000;
      const halfHeight = halfHeightAt(CAMERA_DISTANCE);
      const halfWidth = halfHeight * camera.aspect;
      const frame = { time, still, parallax, small: view.small, halfWidth, halfHeight };

      const target = readScroll();
      const previous = position;
      position = still ? target : ease(position, target, 7, delta);
      if (Math.abs(position - target) < 1e-4) position = target;
      const transition = updateRooms(position);

      parallax.x = ease(parallax.x, still ? 0 : pointer.x, 4, delta);
      parallax.y = ease(parallax.y, still ? 0 : pointer.y, 4, delta);

      // Scrolling quickly makes the liquid slosh.
      const velocity = (position - previous) / Math.max(delta, 0.001);
      const push = clamp(velocity * 0.22, -0.28, 0.28) + Math.sin(time * 1.3) * 0.012;
      slosh = ease(slosh, still ? 0 : push, 3, delta);

      const placed = placeBottle(transition, frame);
      // The surface stays level while the bottle tilts around it.
      bottle.update(transition, slosh - Math.tan(placed.tilt));
      backdrop.update(transition, time, {
        x: 0.5 + (placed.x * 0.72 + 0.12) / (2 * halfWidth),
        y: 0.5 + (placed.y * 0.8 - 0.2) / (2 * halfHeight),
        radius: (1.38 * placed.scale) / (2 * halfHeight),
      });
      ingredients.update(transition, frame);

      renderer.render(scene, camera);
    }

    /* ---------- Render loop: runs only while the stage is on screen ---------- */

    let running = false;
    let onScreen = true;
    let lastTime = 0;

    function loop(now) {
      if (!running) return;
      drawFrame(now, Math.min(MAX_FRAME, (now - lastTime) / 1000 || FIRST_FRAME));
      lastTime = now;
      requestAnimationFrame(loop);
    }

    function updateRunning() {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        lastTime = performance.now();
        requestAnimationFrame(loop);
      } else if (!shouldRun) {
        running = false;
      }
    }

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      updateRunning();
    });
    const sizeObserver = new ResizeObserver(() => {
      resize();
      if (!running) drawFrame(performance.now(), FIRST_FRAME);
    });

    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      running = false;
      visibilityObserver.disconnect();
      sizeObserver.disconnect();
      document.removeEventListener('visibilitychange', updateRunning);
      onContextLost();
    });

    await prepareShaders(renderer, scene, camera);
    resize();
    drawFrame(performance.now(), FIRST_FRAME);
    sizeObserver.observe(stage);
    visibilityObserver.observe(stage);
    document.addEventListener('visibilitychange', updateRunning);
  }

  Object.assign(HalvardScene, { createScene });
})();
