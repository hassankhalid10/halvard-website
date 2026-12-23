/* The bottle: glass, liquid, reflections, printed label and cap. */
(() => {
  const { GLASS, LIQUID, createGlassGeometry, createLiquidGeometry } = HalvardScene;
  const { lerp, smoothstep } = THREE.MathUtils;

  const CAP_RADIUS = 0.43;
  const CAP_RIDGES = 60;
  const LABEL_SIZE = 1024;

  // Transparent layers, drawn from the inside out.
  const ORDER = { glass: 1, liquid: 2, surface: 3, label: 5, reflections: 6 };

  /* ---------- Glass and liquid ---------- */

  function createGlass(geometry) {
    const material = new THREE.MeshPhysicalMaterial({
      transmission: 1,
      roughness: 0,
      ior: 1.45,
      thickness: 1.1,
      attenuationColor: new THREE.Color('#fff4f6'),
      attenuationDistance: 6,
      envMapIntensity: 0.55,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = ORDER.glass;
    return mesh;
  }

  function createLiquidMaterial() {
    const material = new THREE.MeshPhysicalMaterial({
      transmission: 1,
      roughness: 0.02,
      ior: 1.36,
      thickness: 1.5,
      attenuationDistance: 0.95,
      envMapIntensity: 0.5,
      depthWrite: false,
    });
    // Light gathers at the edges and base of the liquid.
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `totalEmissiveRadiance *= clamp(.5 + .55 * vViewPosition.y, .25, 1.3)
        + 2.2 * pow(1. - abs(normal.z), 1.6);`,
      );
    };
    return material;
  }

  /* ---------- Reflections ---------- */

  /** Softbox reflections, and the dark rim that keeps glass readable on a bright background. */
  function createReflections(geometry) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { rimColor: { value: new THREE.Color('#8d9697') } },
      vertexShader: /* glsl */ `
      varying vec3 vSurfaceNormal, vView;

      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.);
        vSurfaceNormal = normalMatrix * normal;
        vView = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec3 vSurfaceNormal, vView;
      uniform vec3 rimColor;

      float softbox(vec2 point, vec2 center, vec2 halfSize, float blur) {
        vec2 outside = abs(point - center) - halfSize;
        return smoothstep(blur, -blur, max(outside.x, outside.y));
      }

      void main() {
        vec3 normal = normalize(vSurfaceNormal);
        vec3 view = normalize(vView);
        vec3 reflected = reflect(-view, normal);
        float fresnel = pow(1. - max(dot(normal, view), 0.), 3.);

        vec2 point = reflected.xy / (1. + abs(reflected.z));
        float light = softbox(point, vec2(-.52, .2), vec2(.085, .34), .012) * .85
          + softbox(point, vec2(.58, .02), vec2(.03, .3), .012) * .55
          + softbox(point, vec2(.05, .66), vec2(.3, .05), .02) * .6;
        float rim = smoothstep(.1, .8, fresnel) * .42;

        gl_FragColor = vec4(rimColor * rim + vec3(light), clamp(rim + light * .6, 0., 1.));
        #include <colorspace_fragment>
      }
    `,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = ORDER.reflections;
    return mesh;
  }

  /* ---------- Label ---------- */

  /** Prints the name, and a mark for each hour at the level the liquid has reached by then. */
  function createLabelTexture(rooms) {
    const canvas = document.createElement('canvas');
    canvas.width = LABEL_SIZE;
    canvas.height = LABEL_SIZE;

    // The square canvas is stretched over a taller plane, so squash the drawing to match.
    const stretch = GLASS.height / GLASS.width;
    const context = canvas.getContext('2d');
    context.scale(1, 1 / stretch);
    context.fillStyle = '#fff';

    const nameY = 560 * stretch;
    context.textAlign = 'center';
    context.letterSpacing = '14px';
    context.font = '400 92px "Marcellus",Georgia,serif';
    context.fillText('HALVARD', 437, nameY);
    context.letterSpacing = '1px';
    context.font = '500 32px "Instrument Sans",Arial';
    context.fillText('Eau de parfum, 50 ml', 430, nameY + 56);

    const middle = LABEL_SIZE / 2;
    context.textAlign = 'left';
    context.font = '500 29px "Instrument Sans",Arial';
    for (const { title, level } of rooms.slice(1)) {
      const height = (level * LIQUID.height + LIQUID.lift) / GLASS.height;
      const y = (middle - height * middle) * stretch;
      context.fillRect(742, y - 2, 44, 4);
      context.fillText(title.toLowerCase(), 796, y + 10);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    return texture;
  }

  function createLabel(rooms) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(GLASS.width * 2, GLASS.height * 2),
      new THREE.MeshBasicMaterial({
        alphaMap: createLabelTexture(rooms),
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.position.z = GLASS.depth + 0.004;
    mesh.renderOrder = ORDER.label;
    return mesh;
  }

  /* ---------- Cap ---------- */

  /** A shape turned on a lathe, from [radius, height] points. */
  function lathe(points, segments, material) {
    const profile = points.map(([radius, height]) => new THREE.Vector2(radius, height));
    return new THREE.Mesh(new THREE.LatheGeometry(profile, segments), material);
  }

  /** The ridged side of the cap, like a watch crown. */
  function createKnurledBand(material) {
    const geometry = new THREE.CylinderGeometry(CAP_RADIUS, CAP_RADIUS, 0.4, 720, 1, true);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const z = positions.getZ(i);
      const ridge = Math.pow(0.5 + 0.5 * Math.cos(Math.atan2(z, x) * CAP_RIDGES), 2);
      const inset = 1 - 0.035 * ridge;
      positions.setX(i, x * inset);
      positions.setZ(i, z * inset);
    }
    geometry.computeVertexNormals();

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = 1.56;
    return mesh;
  }

  /** Knurled steel over a brass ring. */
  function createCap() {
    const steel = new THREE.MeshStandardMaterial({
      color: '#8f9698',
      metalness: 1,
      roughness: 0.26,
      envMapIntensity: 1.5,
    });
    const brass = new THREE.MeshStandardMaterial({
      color: '#c99a48',
      metalness: 1,
      roughness: 0.2,
      envMapIntensity: 1.4,
    });

    const top = [
      [CAP_RADIUS - 0.03, 1.755],
      [CAP_RADIUS, 1.765],
      [CAP_RADIUS, 1.83],
      [CAP_RADIUS - 0.015, 1.86],
      [CAP_RADIUS - 0.05, 1.875],
      [0, 1.875],
    ];
    const ring = [
      [0.3, 1.28],
      [CAP_RADIUS - 0.02, 1.28],
      [CAP_RADIUS, 1.295],
      [CAP_RADIUS, 1.35],
      [CAP_RADIUS - 0.02, 1.365],
      [0.3, 1.365],
    ];
    const neck = [
      [0, 1.16],
      [0.3, 1.16],
      [0.3, 1.29],
    ];

    return [
      createKnurledBand(steel),
      lathe(top, 96, steel),
      lathe(ring, 96, brass),
      lathe(neck, 64, steel),
    ];
  }

  /* ---------- Assembly ---------- */

  function createBottle(rooms) {
    const glassGeometry = createGlassGeometry();
    const liquid = createLiquidGeometry();

    const liquidMaterial = createLiquidMaterial();
    const liquidBody = new THREE.Mesh(liquid.body, liquidMaterial);
    liquidBody.renderOrder = ORDER.liquid;

    const surfaceMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const liquidSurface = new THREE.Mesh(liquid.surface, surfaceMaterial);
    liquidSurface.renderOrder = ORDER.surface;

    const label = createLabel(rooms);

    const group = new THREE.Group();
    group.add(
      createGlass(glassGeometry),
      liquidBody,
      liquidSurface,
      createReflections(glassGeometry),
      label,
      ...createCap(),
    );

    const liquidColor = new THREE.Color();
    const nextColor = new THREE.Color();
    const white = new THREE.Color('#fff');

    return {
      group,

      /** Sets the liquid level, its surface slope and the colours for a transition. */
      update({ from, to, progress }, slope) {
        const start = rooms[from];
        const end = rooms[to];

        liquid.fill(lerp(start.level, end.level, progress), slope);

        liquidColor.set(start.liquid).lerp(nextColor.set(end.liquid), progress);
        liquidMaterial.attenuationColor.copy(liquidColor);
        liquidMaterial.emissive.copy(liquidColor);
        liquidMaterial.emissiveIntensity = lerp(start.glow, end.glow, progress);
        surfaceMaterial.color.copy(liquidColor).lerp(white, 0.12);

        const inkProgress = smoothstep(progress, 0.45, 0.6);
        label.material.color.set(start.ink).lerp(nextColor.set(end.ink), inkProgress);
      },
    };
  }

  Object.assign(HalvardScene, { createBottle });
})();
