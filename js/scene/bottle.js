/* The bottle: glass, liquid, reflections, printed label and cap. */
(() => {
  const { GLASS, LIQUID, createGlassGeometry, createLiquidGeometry } = HalvardScene;
  const { lerp } = THREE.MathUtils;

  const CAP_RADIUS = 0.43;
  const CAP_RIDGES = 60;
  const LABEL_SIZE = 1024;
  const OWNER_SIZE = 72;
  const OWNER_WIDTH = 600;
  const EMPTY = -0.96; // liquid level below which nothing is drawn

  // Transparent layers, drawn from the inside out.
  const ORDER = { glass: 1, liquid: 2, surface: 3, reflections: 5, label: 6 };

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

  /**
   * Softbox reflections, the dark rim that keeps glass readable on a bright background,
   * and a light that follows the pointer.
   */
  function createReflections(geometry) {
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: {
        rimColor: { value: new THREE.Color('#8d9697') },
        lightColor: { value: new THREE.Color('#fff') },
        glint: { value: new THREE.Vector3() }, // x and y as the camera sees them, strength
      },
      vertexShader: /* glsl */ `
      varying vec3 vSurfaceNormal, vView;
      varying float vFlat; // 1 on the flat front and back

      void main() {
        vFlat = smoothstep(.93, 1., abs(normal.z));
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.);
        vSurfaceNormal = normalMatrix * normal;
        vView = -viewPosition.xyz;
        gl_Position = projectionMatrix * viewPosition;
      }
    `,
      fragmentShader: /* glsl */ `
      varying vec3 vSurfaceNormal, vView;
      varying float vFlat;
      uniform vec3 rimColor, lightColor, glint;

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
        // A softbox would cover the whole front for a moment as the bottle turns.
        light *= 1. - .75 * vFlat;

        // Near the pointer the edges light up, and a soft streak crosses the front.
        vec2 fromGlint = -vView.xy - glint.xy;
        float near = exp(-dot(fromGlint, fromGlint) * 1.6) * glint.z;
        float streak = exp(-pow((fromGlint.x + fromGlint.y * .35) * 5., 2.));
        light += near * (streak * .13 + smoothstep(.03, .5, fresnel) * .9);

        float rim = smoothstep(.1, .8, fresnel) * .42;

        gl_FragColor = vec4(rimColor * rim + lightColor * light, clamp(rim + light * .6, 0., 1.));
        #include <colorspace_fragment>
      }
    `,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = ORDER.reflections;
    return mesh;
  }

  /* ---------- Label ---------- */

  /**
   * Prints the label. During the story it has a mark for each hour, at the level the
   * liquid has reached by then. Each perfume has its name there instead, and below it
   * the name of its owner, if the visitor typed one.
   */
  function drawLabel(texture, { marks = [], name = '', owner = '' }) {
    const canvas = texture.image;
    canvas.width = LABEL_SIZE; // also clears it
    canvas.height = LABEL_SIZE;

    // The square canvas is stretched over a taller plane, so squash the drawing to match.
    const stretch = GLASS.height / GLASS.width;
    const context = canvas.getContext('2d');
    context.scale(1, 1 / stretch);
    context.fillStyle = '#fff';

    // The name sits between the levels of 9 pm and 1 am, so the liquid never rests across it.
    const nameY = (name ? 520 : 610) * stretch;
    const centre = name ? LABEL_SIZE / 2 : 437;
    context.textAlign = 'center';
    context.letterSpacing = '14px';
    context.font = '400 92px "Marcellus",Georgia,serif';
    context.fillText('HALVARD', centre + (name ? 7 : 0), nameY);
    context.letterSpacing = '1px';
    context.font = '500 32px "Instrument Sans",Arial';
    if (name) {
      context.fillText('Eau de parfum, 50 ml', centre, nameY + 142);
      context.font = '400 56px "Marcellus",Georgia,serif';
      context.fillText(name, centre, nameY + 82);
      if (owner) drawOwner(context, owner, centre, nameY);
    } else {
      context.fillText('Eau de parfum, 50 ml', centre - 7, nameY + 50);
    }

    const middle = LABEL_SIZE / 2;
    context.textAlign = 'left';
    context.font = '500 29px "Instrument Sans",Arial';
    for (const { title, level } of marks) {
      const height = (level * LIQUID.height + LIQUID.lift) / GLASS.height;
      const y = (middle - height * middle) * stretch;
      context.fillRect(764, y - 2, 96, 4);
      context.fillText(title.toLowerCase(), 766, y - 14);
    }

    texture.needsUpdate = true;
  }

  /** The owner's name under a short line, made smaller if it is too wide for the glass. */
  function drawOwner(context, owner, centre, nameY) {
    const setSize = (size) => {
      context.font = `400 ${size}px "Marcellus",Georgia,serif`;
    };
    context.fillRect(centre - 36, nameY + 190, 72, 3);
    context.letterSpacing = '0px'; // spacing would break joined scripts, such as Urdu
    setSize(OWNER_SIZE);
    setSize(OWNER_SIZE * Math.min(1, OWNER_WIDTH / context.measureText(owner).width));
    context.fillText(owner, centre, nameY + 272);
  }

  function createLabelTexture(print) {
    const texture = new THREE.CanvasTexture(document.createElement('canvas'));
    texture.anisotropy = 8;
    drawLabel(texture, print);
    return texture;
  }

  function createLabel(texture) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(GLASS.width * 2, GLASS.height * 2),
      new THREE.MeshBasicMaterial({
        alphaMap: texture,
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
  function createCap({ cap, ring: ringColor }) {
    const steel = new THREE.MeshStandardMaterial({
      color: cap,
      metalness: 1,
      roughness: 0.26,
      envMapIntensity: 1.5,
    });
    const brass = new THREE.MeshStandardMaterial({
      color: ringColor,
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

    return {
      steel,
      brass,
      meshes: [
        createKnurledBand(steel),
        lathe(top, 96, steel),
        lathe(ring, 96, brass),
        lathe(neck, 64, steel),
      ],
    };
  }

  /* ---------- Assembly ---------- */

  function createBottle(looks, firstPerfume) {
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

    const storyLabel = createLabelTexture({ marks: looks.slice(1, firstPerfume) });
    const labels = looks.map((look, index) =>
      index < firstPerfume ? storyLabel : createLabelTexture({ name: look.label }),
    );
    const label = createLabel(storyLabel);

    let owner = '';
    const printedOwners = looks.map(() => '');

    /**
     * Prints the owner's name on one label that doesn't have it yet, the one on show first.
     * One label a frame, so a switch to another perfume never has to wait for its label.
     */
    function printOwner(shown) {
      const isOld = (look) => look >= firstPerfume && printedOwners[look] !== owner;
      const look = isOld(shown) ? shown : printedOwners.findIndex((_, index) => isOld(index));
      if (look < 0) return;
      printedOwners[look] = owner;
      drawLabel(labels[look], { name: looks[look].label, owner });
    }

    const glass = createGlass(glassGeometry);
    const reflections = createReflections(glassGeometry);
    const cap = createCap(looks[0]);

    const group = new THREE.Group();
    group.add(
      glass,
      liquidBody,
      liquidSurface,
      reflections,
      label,
      ...cap.meshes,
    );

    const liquidColor = new THREE.Color();
    const nextColor = new THREE.Color();
    const white = new THREE.Color('#fff');

    const mix = (target, start, end, amount) =>
      target.set(start).lerp(nextColor.set(end), amount);

    return {
      group,
      labels: [...new Set(labels)],

      /** Prints a name on the bottles of the perfumes. */
      setOwner(name) {
        owner = name;
      },

      /** Puts the light that follows the pointer at a point in front of the camera. */
      setGlint({ x, y, strength }) {
        reflections.material.uniforms.glint.value.set(x, y, strength);
      },

      /**
       * Sets the liquid and the materials for a transition.
       * `level` is the liquid height, `tint` moves its colour from one look to the
       * next, and `parts` does the same for the glass, cap and label.
       */
      update({ from, to, level, tint, parts }, slope) {
        const start = looks[from];
        const end = looks[to];

        const hasLiquid = level > EMPTY;
        liquidBody.visible = hasLiquid;
        liquidSurface.visible = hasLiquid;
        if (hasLiquid) liquid.fill(level, slope);

        mix(liquidColor, start.liquid, end.liquid, tint);
        liquidMaterial.attenuationColor.copy(liquidColor);
        liquidMaterial.emissive.copy(liquidColor);
        liquidMaterial.emissiveIntensity = lerp(start.glow, end.glow, tint);
        surfaceMaterial.color.copy(liquidColor).lerp(white, 0.12);

        mix(glass.material.color, start.glass, end.glass, parts);
        mix(cap.steel.color, start.cap, end.cap, parts);
        mix(cap.brass.color, start.ring, end.ring, parts);
        mix(reflections.material.uniforms.lightColor.value, start.light, end.light, parts);
        mix(label.material.color, start.ink, end.ink, parts);
        const shown = parts > 0.5 ? to : from;
        printOwner(shown);
        label.material.alphaMap = labels[shown];
      },
    };
  }

  Object.assign(HalvardScene, { createBottle, EMPTY });
})();
