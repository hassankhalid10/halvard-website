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

  /** A curved, slightly rippled tobacco leaf. */
  function createLeaf() {
    const geometry = new THREE.PlaneGeometry(1, 1, 24, 24);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const across = positions.getX(i) * 2; // -1 to 1
      const along = positions.getY(i) + 0.5; // 0 to 1
      const taper = Math.pow(clamp(along * 0.94 + 0.03, 0, 1), 0.72);
      const halfWidth = 0.42 * Math.pow(Math.sin(Math.PI * taper), 0.7);
      const x = across * halfWidth;
      const curl = 0.9 * x * x + 0.28 * (along - 0.5) ** 2;
      const ripple = 0.05 * Math.sin(across * 3 + along * 5);
      positions.setXYZ(i, x, (along - 0.5) * 0.95, curl + ripple);
    }
    geometry.computeVertexNormals();
    return new THREE.Mesh(
      geometry,
      createMaterial('#74441c', { side: THREE.DoubleSide, roughness: 0.55, clearcoat: 0.25 }),
    );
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

  function createResin(radius) {
    return new THREE.Mesh(
      createLump(radius, 0.09, 1.5, 32),
      createMaterial('#8a3f0c', {
        roughness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        emissive: '#4a1c02',
        emissiveIntensity: 0.5,
      }),
    );
  }

  /* ---------- Placement ---------- */

  /** A stop outside the view, where the ingredient has shrunk to nothing. */
  const hidden = (x, y, z) => [x, y, z, 0];

  /**
   * Each path has one stop per look, the four rooms and then the three perfumes: [x, y, z, size].
   * x and y are fractions of the visible half-width and half-height.
   */
  const createItems = () => [
    {
      object: createPeel(),
      path: [
        [-0.56, 0.5, -0.8, 0.8],
        [-0.62, -0.02, 1.3, 1.35],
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
      object: createLeaf(),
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
      object: createLeaf(),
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
      object: createLeaf(),
      path: [
        hidden(0, -1.6, -1),
        hidden(0, -1.6, -1),
        [0.02, -0.62, -1.4, 0.75],
        hidden(0, 1.6, -1),
        hidden(-0.3, 1.6, -1),
        [-0.27, 0.62, -1.2, 0.7],
        hidden(-0.3, 1.6, -1),
      ],
      rotation: [0.8, 0.2, 1.8],
    },
    {
      object: createResin(0.3),
      path: [
        hidden(-0.5, -1.6, 1),
        hidden(-0.5, -1.6, 1),
        hidden(-0.5, -1.6, 1),
        [-0.12, 0.58, 1.1, 1],
        hidden(0.9, 1.6, 1),
        hidden(0.9, 1.6, 1),
        [0.58, 0.44, 1.1, 0.95],
      ],
      rotation: [0.3, 0.6, 0.1],
    },
    {
      object: createResin(0.22),
      path: [
        hidden(0.8, -1.6, 1),
        hidden(0.8, -1.6, 1),
        hidden(0.8, -1.6, 1),
        [0.9, -0.5, 1.3, 1.15],
        hidden(0.4, 1.6, 0.6),
        hidden(0.4, 1.6, 0.6),
        [0.4, 0.7, 0.4, 0.8],
      ],
      rotation: [0.9, 0.1, 0.4],
    },
  ];

  function createIngredients() {
    const items = createItems();

    return {
      objects: items.map((item) => item.object),

      update({ from, to, items: progress }, { time, still, parallax, small, halfWidth, halfHeight }) {
        items.forEach(({ object, path, rotation }, index) => {
          // Stagger the items slightly so they don't all move together.
          const eased = smoothstep(progress * 1.25 - (index % 3) * 0.1, 0, 1);
          const [x, y, z, size] = path[from].map((value, axis) =>
            lerp(value, path[to][axis], eased),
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
