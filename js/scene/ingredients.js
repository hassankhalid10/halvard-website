/* The ingredients that drift around the bottle: orange peel, peppercorns, tobacco leaves and resin. */
(() => {
  const { CAMERA_DISTANCE } = HalvardScene;
  const { clamp, lerp, smoothstep } = THREE.MathUtils;

  /* ---------- Shapes ---------- */

  const createMaterial = (color, options) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.45,
      clearcoat: 0.4,
      clearcoatRoughness: 0.3,
      envMapIntensity: 0.7,
      ...options,
    });

  /** A sphere with smooth, irregular bumps. */
  function createLump(radius, bumpHeight, bumpFrequency, detail) {
    const geometry = new THREE.SphereGeometry(radius, detail * 2, detail);
    const positions = geometry.attributes.position;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i);
      const { x, y, z } = vertex.clone().multiplyScalar(bumpFrequency / radius);
      const bumps =
        Math.sin(x * 1.7 + y) + Math.sin(y * 2.1 - z * 1.3) + Math.sin(z * 1.9 + x * 0.7);
      vertex.multiplyScalar(1 + bumpHeight * bumps);
      positions.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  /** A curl of orange peel: a tapering spiral ribbon, orange outside and pale inside. */
  function createPeel() {
    const length = 120;
    const width = 6;
    const positions = [];
    const indices = [];
    for (let i = 0; i <= length; i++) {
      const along = i / length;
      const angle = along * Math.PI * 3.4;
      const radius = 0.34 - 0.1 * along;
      const ribbon = 0.17 * Math.sqrt(Math.sin(Math.PI * clamp(along * 0.96 + 0.02, 0, 1)));
      for (let j = 0; j <= width; j++) {
        const across = j / width - 0.5;
        const bulge = radius + 0.05 * (1 - 4 * across * across);
        positions.push(
          Math.cos(angle) * bulge,
          (along - 0.5) * 1.05 + across * ribbon * 1.8,
          Math.sin(angle) * bulge,
        );
      }
    }
    for (let i = 0; i < length; i++) {
      for (let j = 0; j < width; j++) {
        const a = i * (width + 1) + j;
        const b = a + width + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const zest = createMaterial('#d98a12', { side: THREE.FrontSide, roughness: 0.5 });
    const pith = createMaterial('#fff3cf', { side: THREE.BackSide, roughness: 0.9, clearcoat: 0 });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, zest), new THREE.Mesh(geometry, pith));
    return group;
  }

  const LEAF_VEINS = 9; // side veins on each half of a leaf
  const VEIN_SLANT = 2.2; // how far they climb towards the tip, in gaps between veins

  /** Random numbers that are the same on every visit. */
  function createRandom(seed) {
    let state = seed;
    return () => {
      state = (state * 16807) % 2147483647;
      return state / 2147483647;
    };
  }

  /**
   * Draws the surface of a cured tobacco leaf: its colours, and its height for the bump
   * map. Both are drawn here because WebGL can't read image files from a folder.
   */
  function drawLeafTextures() {
    const width = 512;
    const height = 1024;
    const random = createRandom(7);
    const createSheet = (fill) => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      context.fillStyle = fill;
      context.fillRect(0, 0, width, height);
      context.lineCap = 'round';
      return context;
    };
    const color = createSheet('#80491f');
    const bump = createSheet('#808080');

    // Uneven curing: soft patches, then small specks.
    const patches = ['#a8692f', '#4f2810', '#8f5526', '#6a3714', '#b57a3c'];
    for (let i = 0; i < 90; i++) {
      const x = random() * width;
      const y = random() * height;
      const radius = 30 + random() * 110;
      const patch = color.createRadialGradient(x, y, 0, x, y, radius);
      const tint = patches[i % patches.length];
      patch.addColorStop(0, `${tint}70`);
      patch.addColorStop(1, `${tint}00`);
      color.fillStyle = patch;
      color.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    for (let i = 0; i < 1500; i++) {
      const x = random() * width;
      const y = random() * height;
      const size = 1 + random() * 3;
      color.fillStyle = random() > 0.4 ? 'rgb(48 22 8 / 0.28)' : 'rgb(205 150 86 / 0.22)';
      color.fillRect(x, y, size, size);
      bump.fillStyle = random() > 0.5 ? 'rgb(255 255 255 / 0.12)' : 'rgb(0 0 0 / 0.14)';
      bump.fillRect(x, y, size * 3, size * 3);
    }

    /** One line on both sheets: a pale ridge with a shadow beside it. */
    const drawVein = (points, thickness, strength) => {
      const trace = (context, style, lineWidth, shift) => {
        context.strokeStyle = style;
        context.lineWidth = lineWidth;
        context.beginPath();
        points.forEach(([x, y]) => context.lineTo(x, y + shift));
        context.stroke();
      };
      trace(color, `rgb(44 20 7 / ${0.5 * strength})`, thickness * 2.2, thickness);
      trace(color, `rgb(206 152 88 / ${0.75 * strength})`, thickness, 0);
      trace(bump, `rgb(0 0 0 / ${0.35 * strength})`, thickness * 3, 0);
      trace(bump, `rgb(255 255 255 / ${0.9 * strength})`, thickness, 0);
    };

    const middle = width / 2;
    for (const side of [-1, 1]) {
      for (let vein = 0; vein < LEAF_VEINS; vein++) {
        const points = [];
        for (let step = 0; step <= 12; step++) {
          const across = step / 12;
          const along = (vein + VEIN_SLANT * across) / LEAF_VEINS;
          points.push([middle + side * across * middle, (1 - along) * height + random() * 5]);
        }
        drawVein(points, 3.5, 0.8);
        // Fine veins that branch off towards the next one.
        for (let branch = 1; branch < 12; branch++) {
          const [x, y] = points[branch];
          const bend = (random() - 0.5) * 30;
          drawVein([[x, y], [x + bend, y - 50], [x + bend * 0.4, y - 105]], 1.2, 0.4);
        }
      }
    }
    drawVein([[middle, height], [middle, 0]], 11, 1);

    const createTexture = ({ canvas }) => {
      const texture = new THREE.CanvasTexture(canvas);
      texture.anisotropy = 4;
      return texture;
    };
    const map = createTexture(color);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, bumpMap: createTexture(bump) };
  }

  /** The dry, matt surface that all the leaves share. */
  const createLeafMaterial = (textures) =>
    new THREE.MeshStandardMaterial({
      ...textures,
      bumpScale: 2.5,
      side: THREE.DoubleSide,
      roughness: 0.82,
      envMapIntensity: 0.75,
    });

  /** A dried tobacco leaf: pointed, creased along its veins, with curled and uneven edges. */
  function createLeaf(material, { seed, curl, twist, bend }) {
    const geometry = new THREE.PlaneGeometry(1, 1, 48, 96);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const across = positions.getX(i) * 2; // -1 to 1
      const along = positions.getY(i) + 0.5; // 0 at the stem, 1 at the tip
      const side = Math.abs(across);

      const blade = clamp((along - 0.07) / 0.93, 0, 1);
      const outline = 1.75 * Math.pow(blade, 0.62) * Math.pow(1 - blade, 0.9);
      const edge =
        1 + 0.05 * Math.sin(along * 23 + seed + across) + 0.035 * Math.sin(along * 51 + seed * 3);
      const halfWidth = 0.35 * outline * edge + 0.013 * (1 - along);

      // The leaf folds at the middle, puffs up between the veins and rolls in at the edges.
      const between = along * LEAF_VEINS - side * VEIN_SLANT;
      const puff = -0.016 * Math.cos(between * Math.PI * 2) * Math.sin(Math.PI * side);
      const crumple =
        0.022 * side * Math.sin(along * 17 + across * 4 + seed) +
        0.03 * side * side * Math.sin(along * 29 + seed * 2);
      const roll = side * side * curl * (1 + 0.5 * Math.sin(along * 6 + seed + across));
      const flatX = across * halfWidth * Math.cos(roll * 0.9);
      const flatZ = halfWidth * (0.3 * side + 0.75 * side * Math.sin(roll)) + (puff + crumple) * outline;

      const turn = twist * (along - 0.5);
      const lengthwise = bend * (along - 0.5) ** 2 + 0.03 * Math.sin(along * 7 + seed);
      positions.setXYZ(
        i,
        flatX * Math.cos(turn) - flatZ * Math.sin(turn) + 0.05 * Math.sin(along * 3 + seed),
        (along - 0.5) * 1.2,
        flatX * Math.sin(turn) + flatZ * Math.cos(turn) + lengthwise,
      );
    }
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  }

  function createPeppercorns() {
    const offsets = [
      [0, 0, 0],
      [0.27, 0.1, 0.05],
      [-0.2, 0.2, -0.1],
      [0.1, 0.32, 0.08],
      [0.02, -0.27, 0.1],
    ];
    const geometry = createLump(0.12, 0.035, 4.6, 32);
    const material = createMaterial('#2a2522', { roughness: 0.5, envMapIntensity: 1.3 });
    const group = new THREE.Group();
    for (const [x, y, z] of offsets) {
      const peppercorn = new THREE.Mesh(geometry, material);
      peppercorn.position.set(x, y, z);
      peppercorn.rotation.set(x * 9, y * 9, 0);
      group.add(peppercorn);
    }
    return group;
  }

  /**
   * A drop of amber resin. The shader follows the view into the drop: thin parts glow
   * like honey, thick parts turn deep red, and cloudy swirls float inside. Real
   * transmission would show only the dark background behind it.
   */
  function createResin(radius, seed) {
    const geometry = createLump(radius, 0.075, 1.5, 48);
    geometry.scale(0.88, 1.14, 0.8);

    const material = createMaterial('#1c0802', {
      roughness: 0.2,
      clearcoat: 0.6,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.55,
      emissive: '#fff',
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.resin = { value: new THREE.Vector2(radius, seed) };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec2 resin; // radius, seed
          varying vec3 vInside, vEye;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vInside = position / resin.x;
          vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz / resin.x;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec2 resin;
          varying vec3 vInside, vEye;

          float swirl(vec3 p) {
            p += .55 * sin(p.yzx * 2.1 + resin.y);
            p += .3 * sin(p.zxy * 4.3);
            p += .12 * sin(p.yzx * 9.7);
            return .5 + .5 * sin(p.x * 3.4 + p.y * 1.9) * sin(p.y * 3.1 - p.z * 2.3);
          }

          // A few bubbles and specks, at most one per cell of a grid.
          float speck(vec3 p) {
            vec3 cell = floor(p * 3.2);
            vec3 random = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)),
              dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6))) + resin.y) * 43758.5);
            float distance = length(fract(p * 3.2) - .25 - .5 * random);
            return step(.6, random.x) * smoothstep(.17, .07, distance);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          // Small dents: a raw drop is never polished.
          vec3 dents = sin(vInside.yzx * 7. + 2. * sin(vInside.zxy * 5. + resin.y));
          normal = normalize(normal + .13 * dents + .05 * sin(vInside.zxy * 23. + dents * 3.));`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `vec3 inward = normalize(normalize(vInside - vEye) - .5 * normalize(vInside));
          float depth = clamp(-2. * dot(inward, vInside), 0., 2.2);
          float cloud = 0.;
          float specks = 0.;
          for (int i = 0; i < 10; i++) {
            float along = (float(i) + .5) / 10.;
            vec3 inside = vInside + inward * depth * along;
            cloud += smoothstep(.5, .85, swirl(inside)) * (1. - .6 * along) * .2;
            specks = max(specks, speck(inside) * (1. - .7 * along));
          }
          cloud = min(cloud, 1.);
          // The light comes from the upper left, so it gathers at the lower right.
          float gathered = pow(max(dot(normal, normalize(vec3(.5, -.62, .45))), 0.), 1.6);
          vec3 honey = vec3(1., .62, .2) * exp(-depth * vec3(.32, 1.15, 2.6));
          totalEmissiveRadiance = honey * (.16 + 1.15 * gathered) * (1. - .8 * cloud) * (1. - .6 * specks)
            + vec3(.42, .15, .03) * cloud * (.12 + .8 * gathered)
            + vec3(.6, .32, .1) * specks * gathered * .5;`,
        );
    };
    return new THREE.Mesh(geometry, material);
  }

  /* ---------- Placement ---------- */

  /** A stop outside the view, where the ingredient has shrunk to nothing. */
  const hidden = (x, y, z) => [x, y, z, 0];

  /**
   * Each path has one stop per look, the four rooms and then the three perfumes: [x, y, z, size].
   * x and y are fractions of the visible half-width and half-height, before a close-up.
   * `small` replaces a stop on small screens, where the camera moves in less.
   */
  const createItems = (leaf) => [
    {
      object: createPeel(),
      path: [
        [-0.56, 0.5, -0.8, 0.8],
        [-0.52, 0.2, 1.3, 1.2],
        hidden(-0.8, 1.6, 1),
        hidden(-0.8, 1.6, 1),
        [-0.52, 0.42, 0.9, 1],
        hidden(-0.9, 1.6, 1),
        hidden(-0.9, 1.6, 1),
      ],
      rotation: [0.5, 0.2, 0.7],
    },
    {
      object: createPeppercorns(),
      path: [
        [0.64, -0.3, 1, 1],
        [0.9, 0.44, 0.6, 1.2],
        hidden(1, 1.6, 0.5),
        hidden(1, 1.6, 0.5),
        [0.56, 0.42, 0.8, 1],
        hidden(0.9, 1.6, 0.5),
        [-0.56, 0.36, 0.8, 0.9],
      ],
      rotation: [0.2, 0.4, 0],
    },
    {
      object: createLeaf(leaf, { seed: 1, curl: 0.9, twist: 0.7, bend: 0.5 }),
      path: [
        [0.8, 0.5, -1.2, 0.7],
        hidden(0.6, -1.5, 1),
        [0.3, 0.5, 1.2, 1.05],
        hidden(0.3, 1.6, 1),
        hidden(0.7, 1.6, 1),
        [0.52, 0.5, 1.1, 1],
        hidden(0.7, 1.6, 1),
      ],
      rotation: [-0.5, 0.5, 0.6],
    },
    {
      object: createLeaf(leaf, { seed: 4, curl: 1.2, twist: -0.9, bend: 0.7 }),
      path: [
        hidden(-1, -1.5, 0),
        hidden(-1, -1.5, 0),
        [-0.93, -0.5, 1, 1.25],
        hidden(-1, 1.6, 0),
        hidden(-0.8, 1.6, 0.5),
        [-0.55, 0.34, 0.9, 1.05],
        hidden(-0.8, 1.6, 0.5),
      ],
      rotation: [-0.7, -0.3, -0.9],
    },
    {
      object: createLeaf(leaf, { seed: 8, curl: 0.7, twist: 1.1, bend: -0.5 }),
      path: [
        hidden(0, -1.6, -1),
        hidden(0, -1.6, -1),
        [-0.14, -0.62, -1.4, 0.75],
        hidden(0, 1.6, -1),
        hidden(-0.3, 1.6, -1),
        [-0.27, 0.62, -1.2, 0.7],
        hidden(-0.3, 1.6, -1),
      ],
      rotation: [0.8, 0.2, 1.8],
    },
    {
      object: createResin(0.3, 1),
      path: [
        hidden(-0.5, -1.6, 1),
        hidden(-0.5, -1.6, 1),
        hidden(-0.5, -1.6, 1),
        [0.1, -0.65, 1.1, 0.7],
        hidden(0.9, 1.6, 1),
        hidden(0.9, 1.6, 1),
        [0.58, 0.44, 1.1, 0.95],
      ],
      small: { 3: [-0.12, 0.58, 1.1, 1] },
      rotation: [0.3, 0.6, 0.1],
    },
    {
      object: createResin(0.22, 5),
      path: [
        hidden(0.8, -1.6, 1),
        hidden(0.8, -1.6, 1),
        hidden(0.8, -1.6, 1),
        [-0.13, 0.1, 0.4, 0.8],
        hidden(0.4, 1.6, 0.6),
        hidden(0.4, 1.6, 0.6),
        [0.36, 0.5, 0.4, 0.8],
      ],
      small: { 3: [0.9, -0.5, 1.3, 1.15] },
      rotation: [0.9, 0.1, 0.4],
    },
  ];

  function createIngredients() {
    const leafTextures = drawLeafTextures();
    const items = createItems(createLeafMaterial(leafTextures));

    return {
      textures: Object.values(leafTextures),
      objects: items.map((item) => item.object),

      update({ from, to, items: progress }, { time, still, parallax, small, halfWidth, halfHeight }) {
        items.forEach(({ object, path, small: smallStops, rotation }, index) => {
          const stopAt = (look) => (small && smallStops?.[look]) || path[look];
          const end = stopAt(to);
          // Stagger the items slightly so they don't all move together.
          const eased = smoothstep(progress * 1.25 - (index % 3) * 0.1, 0, 1);
          const [x, y, z, size] = stopAt(from).map((value, axis) =>
            lerp(value, end[axis], eased),
          );

          const scale = size * (small ? 0.52 : 0.85);
          object.visible = scale > 0.01;
          if (!object.visible) return;
          object.scale.setScalar(scale);

          // Nearer items cover less of the view and move more with the pointer.
          const perspective = (CAMERA_DISTANCE - z) / CAMERA_DISTANCE;
          const shift = 0.05 + 0.07 * (z + 1.5);
          const screenY = small ? y * 0.62 + 0.24 : y;
          const bob = still ? 0 : Math.sin(time * 0.6 + index * 1.9) * 0.05;
          object.position.set(
            x * halfWidth * perspective - parallax.x * shift,
            screenY * halfHeight * perspective + bob + parallax.y * shift,
            z,
          );

          const rock = still ? 0 : Math.sin(time * 0.3 + index) * 0.18;
          const spin = still ? 0 : time * 0.08;
          object.rotation.set(
            rotation[0] + rock + eased * 1.2,
            rotation[1] + spin + eased * 1.6,
            rotation[2],
          );
        });
      },
    };
  }

  Object.assign(HalvardScene, { createIngredients });
})();
