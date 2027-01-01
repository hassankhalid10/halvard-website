/*
 * The 3D story: camera, sizing and the render loop.
 * Everything visible is built in the neighbouring modules.
 */
(() => {
  const {
    createBackdrop,
    createBottle,
    EMPTY,
    createIngredients,
    addStudioLighting,
    CAMERA_DISTANCE,
    FIELD_OF_VIEW,
    halfHeightAt,
  } = HalvardScene;
  const { clamp, lerp, smoothstep } = THREE.MathUtils;

  const SMALL_SCREEN = 900; // px, matches the breakpoint in story.css
  const FONT_TIMEOUT = 2500; // ms
  const FIRST_FRAME = 0.016; // seconds
  const MAX_FRAME = 0.05; // seconds

  // Bottle placement per room, and then for the perfumes. x and y are fractions of the visible half-width and half-height.
  // The first room has none: there the bottle covers the still image, see `measureStill`.
  const PLACEMENTS = [
    null,
    { x: 0.5, y: -0.1, tilt: 0.09, scale: 1 },
    { x: -0.46, y: -0.08, tilt: -0.08, scale: 1 },
    { x: 0.44, y: -0.1, tilt: 0.1, scale: 0.98 },
    { x: 0, y: -0.04, tilt: 0, scale: 1.06 },
  ];
  const SMALL_PLACEMENTS = [
    null,
    { x: 0.2, y: 0.06, tilt: 0.1, scale: 1.12 },
    { x: -0.16, y: 0.06, tilt: -0.06, scale: 1.12 },
    { x: 0.18, y: 0.06, tilt: 0.08, scale: 1.12 },
    { x: 0, y: 0.13, tilt: 0, scale: 1.08 },
  ];

  /**
   * Close-ups: the camera moves in while an hour is on screen, and back out before the
   * bottle crosses over. `focus` is a point on the bottle, in its own units, and
   * `screen` is where that point ends up, from -1 to 1. One per room.
   */
  const CLOSE_UPS = [
    null,
    { focus: [0, 1.3], screen: [0.46, 0.3], distance: 6.4 }, // the cap
    { focus: [0, -0.1], screen: [-0.44, 0], distance: 6.1 }, // the label
    { focus: [0, -0.4], screen: [0.44, -0.12], distance: 6.1 }, // the last of the perfume
  ];
  // The text sits below the bottle here, so the camera moves in less and keeps the base above it.
  const SMALL_CLOSE_UPS = [
    null,
    { focus: [0, -1.2], screen: [0.12, -0.24], distance: 8.1 },
    { focus: [0, -1.2], screen: [-0.1, -0.24], distance: 8.1 },
    { focus: [0, -1.2], screen: [0.12, -0.24], distance: 8.1 },
  ];

  // On phones an hour's bottle stands between the menu and its text, in pixels from the top.
  const PHONE = 520; // px, matches the breakpoint in story.css
  const SIDEWAYS = 560; // px high, for a phone on its side: there the text stands beside the bottle
  const PHONE_TOP = 62;
  const PHONE_GAP = 8;
  const BOTTLE_HEIGHT = 3.3; // in bottle units, with room for the tilt
  const BOTTLE_FOOT = 1.32; // from the centre of the bottle down

  // The still image is this many bottle units wide, with the centre of the bottle this far down.
  const STILL_WIDTH = 2.4;
  const STILL_CENTRE = 2;
  const DROP = 0.27; // the bottle hangs this far below its placement, to make room for the cap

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

  /**
   * Turns a transition into what each part of the scene does.
   *
   * During the story everything follows the scroll. When the perfume is switched,
   * the bottle drains, makes one turn, changes while it faces away, and refills.
   */
  function direct({ from, to, progress, switching }, looks, firstPerfume) {
    const start = looks[from].level;
    const end = looks[to].level;

    if (!switching) {
      const entersPerfumes = to >= firstPerfume;
      return {
        from,
        to,
        progress,
        items: progress,
        level: lerp(start, end, entersPerfumes ? smoothstep(progress, 0.4, 1) : progress),
        tint: progress,
        parts: smoothstep(progress, 0.44, 0.58),
        turn: entersPerfumes
          ? Math.PI * 2 * smoothstep(progress, 0, 1)
          : Math.sin(progress * Math.PI) * 0.55,
        push: 0,
      };
    }
    return {
      from,
      to,
      progress: smoothstep(progress, 0.12, 0.66),
      items: smoothstep(progress, 0.2, 0.95),
      level:
        progress < 0.42
          ? lerp(start, EMPTY - 0.02, smoothstep(progress, 0, 0.34))
          : lerp(EMPTY - 0.02, end, smoothstep(progress, 0.48, 0.96)),
      tint: progress < 0.42 ? 0 : 1,
      parts: smoothstep(progress, 0.38, 0.47),
      turn: Math.PI * 2 * smoothstep(progress, 0.04, 0.82),
      push: Math.sin(progress * Math.PI * 4) * 0.2,
    };
  }

  async function createScene({
    stage,
    canvas,
    looks,
    firstPerfume,
    readScroll,
    updateRooms,
    readOwner,
    onContextLost,
  }) {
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
    const keyLight = addStudioLighting(renderer, scene);
    await pause();
    const backdrop = createBackdrop(looks);
    const bottle = createBottle(looks, firstPerfume);
    await pause();
    const ingredients = createIngredients();
    scene.add(backdrop.mesh, bottle.group, ...ingredients.objects);

    /* ---------- Sizing ---------- */

    const view = { width: 0, height: 0, small: false, sideways: false, fit: 1, first: null, floors: [] };
    const stillImage = stage.querySelector('.still');
    const panels = [...stage.querySelectorAll('.panel')];

    /** The placement that puts the 3D bottle exactly over the still image. */
    function measureStill() {
      const style = getComputedStyle(stillImage);
      const unit = parseFloat(style.width) / STILL_WIDTH; // in pixels
      const halfHeight = halfHeightAt(CAMERA_DISTANCE);
      const scale = (unit * 2 * halfHeight) / view.height;
      const centre = parseFloat(style.top) + STILL_CENTRE * unit;
      return {
        x: (parseFloat(style.left) / view.width) * 2 - 1,
        y: 1 - (centre / view.height) * 2 + (DROP * scale) / halfHeight,
        facing: 0, // the still image is seen from the front, wherever it is
        tilt: 0,
        scale: scale / view.fit,
      };
    }

    /** On phones, makes a bottle smaller and higher where it would stand on the text. */
    function keepAboveText(placement, floor) {
      if (!floor) return placement;
      const perPixel = (2 * halfHeightAt(CAMERA_DISTANCE)) / view.height;
      const room = (floor - PHONE_TOP) * perPixel;
      const scale = Math.min(view.fit * placement.scale, room / BOTTLE_HEIGHT);
      const lowest = halfHeightAt(CAMERA_DISTANCE) - floor * perPixel + (DROP + BOTTLE_FOOT) * scale;
      return {
        ...placement,
        scale: scale / view.fit,
        y: Math.max(placement.y, lowest / halfHeightAt(CAMERA_DISTANCE)),
      };
    }

    /** The same for a close-up: the camera stays further back and lower. */
    function keepCloseUpAboveText(closeUp, floor, scale) {
      if (!floor) return closeUp;
      const perHalfHeight = (BOTTLE_HEIGHT * scale * view.height) / 2 / (floor - PHONE_TOP);
      const distance = Math.max(closeUp.distance, perHalfHeight / halfHeightAt(1));
      const halfHeight = halfHeightAt(distance);
      const lowest = 1 - (2 * floor) / view.height + ((BOTTLE_FOOT + closeUp.focus[1]) * scale) / halfHeight;
      const [x, y] = closeUp.screen;
      return { ...closeUp, distance, screen: [x, Math.max(y, lowest)] };
    }

    function resize() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width === view.width && Math.abs(height - view.height) < 1) return;

      view.width = width;
      view.height = height;
      view.small = width <= SMALL_SCREEN;
      view.sideways = view.small && width > PHONE && height <= SIDEWAYS;

      const pixelRatio = Math.min(devicePixelRatio || 1, view.small ? 2 : 1.75);
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      view.fit = view.small
        ? Math.min(0.7, camera.aspect * 1.08)
        : Math.min(0.94, camera.aspect * 0.7);
      view.first = measureStill();
      view.floors = panels.map((panel, room) =>
        room > 0 && width <= PHONE ? panel.offsetTop - PHONE_GAP : 0,
      );
      camera.updateProjectionMatrix();
      backdrop.resize(view, pixelRatio);
    }

    /* ---------- Pointer parallax ---------- */

    const pointer = { x: 0, y: 0, over: false };
    const parallax = { x: 0, y: 0 };
    const glint = { x: 0, y: 0, strength: 0 }; // the light that follows the pointer

    // The perfumes sit over the stage, so listen on what holds them both.
    stage.parentElement.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointer.x = (event.clientX / view.width) * 2 - 1;
      pointer.y = (event.clientY / view.height) * 2 - 1;
      pointer.over = true;
    });
    stage.parentElement.addEventListener('pointerleave', () => {
      pointer.over = false;
    });

    /* ---------- Drawing ---------- */

    let position = readScroll();
    let slosh = 0;
    let startTime; // the idle motion starts from rest, in line with the still bottle

    /** Moves the bottle for a transition and returns where it ended up. */
    function placeBottle({ from, to, progress, turn }, { time, still, halfWidth, halfHeight }) {
      const placements = view.small ? SMALL_PLACEMENTS : PLACEMENTS;
      const placeOf = (look) => {
        const room = Math.min(look, firstPerfume);
        let placement = placements[room];
        if (placement && view.sideways) placement = { ...placement, x: PLACEMENTS[room].x };
        return placement ? keepAboveText(placement, view.floors[look]) : view.first;
      };
      const start = placeOf(from);
      const end = placeOf(to);
      const between = (key) => lerp(start[key], end[key], progress);

      const scale = view.fit * between('scale');
      const facing = lerp(start.facing ?? start.x, end.facing ?? end.x, progress);
      const bob = still ? 0 : Math.sin(time * 0.8) * 0.035;
      const sway = still ? 0 : Math.sin(time * 0.55) * 0.018;

      const x = between('x') * halfWidth;
      const y = between('y') * halfHeight - DROP * scale + bob;
      const tilt = between('tilt') + sway;

      bottle.group.scale.setScalar(scale);
      bottle.group.position.set(x, y, 0);
      bottle.group.rotation.set(
        0.05 + parallax.y * 0.09,
        parallax.x * 0.24 - facing * 0.32 + (still ? 0 : turn),
        tilt,
      );
      return { x, y, scale, tilt };
    }

    /** Moves the camera in on the bottle and out again as each hour passes. */
    function placeCamera(placed, still) {
      const room = Math.round(position);
      let planned = (view.small ? SMALL_CLOSE_UPS : CLOSE_UPS)[room];
      if (planned && view.sideways) {
        planned = { ...planned, screen: [CLOSE_UPS[room].screen[0], planned.screen[1]] };
      }
      camera.position.set(0, 0, CAMERA_DISTANCE);
      if (!planned || still) return;
      const closeUp = keepCloseUpAboveText(planned, view.floors[room], placed.scale);

      const offset = position - room;
      const amount = smoothstep(offset, -0.42, 0.2) * (1 - smoothstep(offset, 0.2, 0.5));
      const distance = lerp(CAMERA_DISTANCE, closeUp.distance, amount);
      const halfHeight = halfHeightAt(distance);
      const aim = (axis, centre, halfSize) =>
        (centre + closeUp.focus[axis] * placed.scale - closeUp.screen[axis] * halfSize) * amount;
      camera.position.set(
        aim(0, placed.x, halfHeight * camera.aspect),
        aim(1, placed.y, halfHeight),
        distance,
      );
    }

    /** Moves the light on the glass towards the pointer, and fades it out when the pointer leaves. */
    function moveGlint(still, delta) {
      const halfHeight = halfHeightAt(camera.position.z);
      glint.x = ease(glint.x, pointer.x * halfHeight * camera.aspect, 6, delta);
      glint.y = ease(glint.y, -pointer.y * halfHeight, 6, delta);
      glint.strength = ease(glint.strength, pointer.over && !still ? 1 : 0, 3, delta);
      bottle.setGlint(glint);
      keyLight.position.x = -4 + parallax.x * 4;
    }

    const nextLight = new THREE.Color();

    function setLight({ from, to, parts }) {
      const start = looks[from];
      const end = looks[to];
      keyLight.color.set(start.light).lerp(nextLight.set(end.light), parts);
      keyLight.intensity = lerp(start.lightPower, end.lightPower, parts);
      scene.environmentIntensity = lerp(start.reflections, end.reflections, parts);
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
      const transition = direct(updateRooms(position), looks, firstPerfume);

      parallax.x = ease(parallax.x, still ? 0 : pointer.x, 4, delta);
      parallax.y = ease(parallax.y, still ? 0 : pointer.y, 4, delta);

      // Scrolling quickly makes the liquid slosh.
      const velocity = (position - previous) / Math.max(delta, 0.001);
      const push = clamp(velocity * 0.22, -0.28, 0.28) + transition.push + Math.sin(time * 1.3) * 0.012;
      slosh = ease(slosh, still ? 0 : push, 3, delta);

      const placed = placeBottle(transition, frame);
      placeCamera(placed, still);
      moveGlint(still, delta);
      bottle.setOwner(readOwner());
      // The surface stays level while the bottle tilts around it.
      bottle.update(transition, slosh - Math.tan(placed.tilt));
      const { x, y, z } = camera.position;
      const viewHeight = 2 * halfHeightAt(z);
      backdrop.update(transition, time, camera, {
        x: 0.5 + ((placed.x - x) * 0.72 + 0.12) / (viewHeight * camera.aspect),
        y: 0.5 + ((placed.y - y) * 0.8 - 0.2) / viewHeight,
        radius: (1.38 * placed.scale) / viewHeight,
      });
      ingredients.update(transition, frame);
      setLight(transition);

      renderer.render(scene, camera);
    }

    /* ---------- Render loop: runs only while the stage is on screen ---------- */

    let running = false;
    let onScreen = true;
    let lastTime = 0;

    function loop(now) {
      if (!running) return;
      // The first frame can carry a time from just before the loop started, so never go below 0.
      drawFrame(now, clamp((now - lastTime) / 1000 || FIRST_FRAME, 0, MAX_FRAME));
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
    // Send the words, labels and leaves to the graphics card now, so the first switch is smooth.
    for (const texture of [...backdrop.textures, ...bottle.labels, ...ingredients.textures]) {
      await pause();
      renderer.initTexture(texture);
    }
    drawFrame(performance.now(), FIRST_FRAME);
    sizeObserver.observe(stage);
    visibilityObserver.observe(stage);
    document.addEventListener('visibilitychange', updateRunning);
  }

  Object.assign(HalvardScene, { createScene });
})();
