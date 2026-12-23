/* Shapes for the flacon: a heavy, square-shouldered slab of glass with a liquid volume inside. */
(() => {
  const { clamp, lerp } = THREE.MathUtils;

  /** Outer half-width, half-height and half-depth of the glass. */
  const GLASS = { width: 1, height: 1.2, depth: 0.44 };
  /** The same for the liquid, which sits `lift` higher to leave a thick glass base. */
  const LIQUID = { width: 0.83, height: 0.99, depth: 0.27, lift: 0.07 };

  // Superellipse exponents: higher is squarer.
  const OUTLINE_POWER = 7;
  const DEPTH_POWER = 3.4;

  /** The matching coordinate on a superellipse with a radius of 1. */
  const superellipse = (value, power) =>
    Math.pow(Math.max(0, 1 - Math.pow(Math.abs(value), power)), 1 / power);

  /** Distance from the centre, where 1 is on the rounded-square outline. */
  const outlineRadius = (x, y) =>
    Math.pow(
      Math.pow(Math.abs(x), OUTLINE_POWER) + Math.pow(Math.abs(y), OUTLINE_POWER),
      1 / OUTLINE_POWER,
    );

  /** Two triangles per cell for a grid of vertices stored row by row. */
  function gridIndices(rows, columns) {
    const indices = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return indices;
  }

  /** Averages the normals of two vertices that share a position, to hide the seam. */
  function weldNormals(normals, a, b) {
    const x = normals.getX(a) + normals.getX(b);
    const y = normals.getY(a) + normals.getY(b);
    const z = normals.getZ(a) + normals.getZ(b);
    const length = Math.hypot(x, y, z) || 1;
    normals.setXYZ(a, x / length, y / length, z / length);
    normals.setXYZ(b, x / length, y / length, z / length);
  }

  function createGlassGeometry(around = 288, across = 72) {
    const { width, height, depth } = GLASS;
    const positions = [];
    for (let i = 0; i <= around; i++) {
      const angle = (i / around) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const reach = 1 / outlineRadius(cos, sin);
      for (let j = 0; j <= across; j++) {
        const slice = (Math.PI * j) / across - Math.PI / 2; // back to front
        const radius = Math.pow(Math.max(0, Math.cos(slice)), 2 / DEPTH_POWER);
        const side = Math.sin(slice);
        positions.push(
          width * radius * reach * cos,
          height * radius * reach * sin,
          depth * Math.sign(side) * Math.pow(Math.abs(side), 2 / DEPTH_POWER),
        );
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(gridIndices(around, across));
    geometry.computeVertexNormals();

    const normals = geometry.attributes.normal;
    const lastRow = around * (across + 1);
    for (let j = 0; j <= across; j++) weldNormals(normals, j, lastRow + j);
    // Every row meets at the centre of the back and front faces.
    for (let i = 0; i <= around; i++) {
      const back = i * (across + 1);
      normals.setXYZ(back, 0, 0, -1);
      normals.setXYZ(back + across, 0, 0, 1);
    }
    return geometry;
  }

  /** Liquid with a real, level surface. Call `fill` to rebuild it as it drains. */
  function createLiquidGeometry(around = 96, rows = 44) {
    const { width, height, depth, lift } = LIQUID;
    const rowLength = around + 1;

    const bodyPositions = new Float32Array(rowLength * (rows + 1) * 3);
    const body = new THREE.BufferGeometry();
    body.setIndex(gridIndices(rows, around));
    body.setAttribute('position', new THREE.BufferAttribute(bodyPositions, 3));

    // The surface is a fan: vertex 0 is the centre, the rest copy the body's top row.
    const surfacePositions = new Float32Array((rowLength + 1) * 3);
    const surfaceNormals = new Float32Array((rowLength + 1) * 3);
    const surfaceIndices = [];
    for (let i = 1; i <= around; i++) surfaceIndices.push(0, i + 1, i);
    const surface = new THREE.BufferGeometry();
    surface.setIndex(surfaceIndices);
    surface.setAttribute('position', new THREE.BufferAttribute(surfacePositions, 3));
    surface.setAttribute('normal', new THREE.BufferAttribute(surfaceNormals, 3));

    // Fixed bounds, because the vertices move on every frame.
    body.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
    surface.boundingSphere = body.boundingSphere;

    /** `level` runs from -1 (empty) to 1 (full); `slope` tilts the surface. */
    function fill(level, slope) {
      const surfaceY = (x) => clamp(level * height + slope * x, -height * 0.97, height * 0.97);
      const halfWidthAt = (y) => width * superellipse(y / height, OUTLINE_POWER);

      // Plain index writes: this runs for thousands of vertices on every frame.
      for (let row = 0; row <= rows; row++) {
        const rise = 0.5 - 0.5 * Math.cos(((Math.PI * row) / rows) * 0.999);
        for (let i = 0; i <= around; i++) {
          const angle = (-i / around) * Math.PI * 2;
          const cos = Math.cos(angle);
          const spread = Math.sign(cos) * Math.pow(Math.abs(cos), 0.55);

          // x depends on y and y on x, so estimate from the centre and then refine.
          let y = lerp(-height, surfaceY(0), rise);
          let x = halfWidthAt(y) * spread;
          y = lerp(-height, surfaceY(x), rise);
          x = halfWidthAt(y) * spread;

          let z = 0; // the left and right edges, where front meets back
          if (i % (around / 2) !== 0) {
            const radius = Math.min(1, outlineRadius(x / width, y / height));
            z = depth * superellipse(radius, DEPTH_POWER) * Math.sign(Math.sin(angle));
          }

          const offset = (row * rowLength + i) * 3;
          bodyPositions[offset] = x;
          bodyPositions[offset + 1] = y + lift;
          bodyPositions[offset + 2] = z;
          if (row === rows) {
            const rimOffset = (i + 1) * 3;
            surfacePositions[rimOffset] = x;
            surfacePositions[rimOffset + 1] = y + lift;
            surfacePositions[rimOffset + 2] = z;
          }
        }
      }
      surfacePositions[1] = surfaceY(0) + lift;

      const length = Math.hypot(slope, 1);
      for (let i = 0; i <= rowLength; i++) {
        surfaceNormals[i * 3] = -slope / length;
        surfaceNormals[i * 3 + 1] = 1 / length;
      }

      body.attributes.position.needsUpdate = true;
      surface.attributes.position.needsUpdate = true;
      surface.attributes.normal.needsUpdate = true;

      body.computeVertexNormals();
      for (let row = 0; row <= rows; row++) {
        const first = row * rowLength;
        weldNormals(body.attributes.normal, first, first + around);
      }
    }

    return { body, surface, fill };
  }

  Object.assign(HalvardScene, { GLASS, LIQUID, createGlassGeometry, createLiquidGeometry });
})();
