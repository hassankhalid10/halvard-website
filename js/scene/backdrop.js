/* The backdrop: one giant word per look, and the wavy line that drains one look into the next. */
(() => {
  const { CAMERA_DISTANCE, halfHeightAt } = HalvardScene;
  const { clamp } = THREE.MathUtils;

  const DEPTH = -4;
  const CLOSE_UP_GROWTH = 0.15; // how much of a close-up the word joins in
  const SIDEWAYS_WORD = 0.34; // size of a word on a phone on its side, where the text needs the height
  const WORD_FONT = '"Marcellus",Optima,Georgia,serif';

  const vertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

  const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D wordFrom, wordTo;
  uniform vec3 backgroundFrom, backgroundTo, inkFrom, inkTo;
  uniform vec3 shadow; // x, y, radius
  uniform float progress, time, aspect;

  void main() {
    // The boundary between the looks falls as progress goes from 0 to 1.
    float line = 1.09 - 1.18 * progress
      + .022 * sin(vUv.x * aspect * 5. + time * 1.1)
      + .012 * sin(vUv.x * aspect * 11. - time * 1.7);
    float above = smoothstep(-.0012, .0012, vUv.y - line);

    vec3 from = mix(backgroundFrom, inkFrom, texture2D(wordFrom, vUv).r);
    vec3 to = mix(backgroundTo, inkTo, texture2D(wordTo, vUv).r);
    vec3 color = mix(from, to, above);

    // A darker edge just below the line gives it some thickness.
    float edge = smoothstep(.02, .0, abs(vUv.y - line + .012))
      * (1. - above) * step(.001, progress) * step(progress, .999);
    color = mix(color, color * .72, edge * .5);

    // Soft shadow behind the bottle.
    vec2 offset = (vUv - shadow.xy) * vec2(aspect, 1.) / shadow.z;
    color *= 1. - .3 * smoothstep(1.35, .35, length(offset));

    gl_FragColor = vec4(color, 1.);
    #include <colorspace_fragment>
  }
`;

  function createWordTexture() {
    const texture = new THREE.CanvasTexture(document.createElement('canvas'));
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    return texture;
  }

  /** Draws a word in white on black, so the shader can use it as a mask. */
  function drawWord(texture, word, isTitle, { width, height, small, sideways }, pixelRatio) {
    const canvas = texture.image;
    texture.dispose(); // the canvas size may have changed
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;

    const context = canvas.getContext('2d');
    context.scale(pixelRatio, pixelRatio);
    context.fillStyle = '#000';
    context.fillRect(0, 0, width, height);

    const setFontSize = (size) => {
      context.font = `400 ${size}px ${WORD_FONT}`;
    };
    const sizeToFit = (targetWidth) => {
      setFontSize(100);
      return (100 * targetWidth) / context.measureText(word).width;
    };

    const padding = clamp(width * 0.04, 20, 64);
    let size;
    let baseline;
    if (isTitle) {
      size = sizeToFit(width - padding * (small ? 1.6 : 2));
      if (sideways) size = Math.min(size, height * SIDEWAYS_WORD);
      baseline = small ? height * 0.12 + size * 0.75 : height * 0.44 + size * 0.3;
    } else {
      size = Math.min(sizeToFit(width - padding * 1.2), height * (sideways ? SIDEWAYS_WORD : small ? 0.42 : 0.74));
      baseline = small
        ? height * 0.13 + size * 0.72
        : Math.max(height * 0.36 + size * 0.34, 64 + size * 0.7);
    }

    setFontSize(size);
    context.fillStyle = '#fff';
    context.textAlign = 'center';
    context.textBaseline = 'alphabetic';
    context.fillText(word, width / 2, baseline);
    texture.needsUpdate = true;
  }

  function createBackdrop(looks) {
    const textures = looks.map(createWordTexture);
    const uniforms = {
      wordFrom: { value: null },
      wordTo: { value: null },
      backgroundFrom: { value: new THREE.Color() },
      backgroundTo: { value: new THREE.Color() },
      inkFrom: { value: new THREE.Color() },
      inkTo: { value: new THREE.Color() },
      shadow: { value: new THREE.Vector3() },
      progress: { value: 0 },
      time: { value: 0 },
      aspect: { value: 1 },
    };

    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthWrite: false }),
    );
    mesh.renderOrder = -10;

    const size = { width: 1, height: 1 }; // what fills the view from the usual distance

    /** Travels with the camera, so the whole word stays readable during a close-up. */
    function follow({ position }) {
      const closer = 1 - position.z / CAMERA_DISTANCE;
      const scale =
        ((position.z - DEPTH) / (CAMERA_DISTANCE - DEPTH)) * (1 + CLOSE_UP_GROWTH * closer);
      mesh.position.set(position.x, position.y, DEPTH);
      mesh.scale.set(size.width * scale, size.height * scale, 1);
    }

    return {
      mesh,
      textures,

      /** Fills the view and redraws the words at the new size. */
      resize(view, pixelRatio) {
        const aspect = view.width / view.height;
        size.height = 2 * halfHeightAt(CAMERA_DISTANCE - DEPTH);
        size.width = size.height * aspect;
        uniforms.aspect.value = aspect;
        looks.forEach((look, index) => {
          drawWord(textures[index], look.title, index === 0, view, pixelRatio);
        });
      },

      update({ from, to, progress }, time, camera, shadow) {
        follow(camera);
        uniforms.wordFrom.value = textures[from];
        uniforms.wordTo.value = textures[to];
        uniforms.backgroundFrom.value.set(looks[from].background);
        uniforms.backgroundTo.value.set(looks[to].background);
        uniforms.inkFrom.value.set(looks[from].word);
        uniforms.inkTo.value.set(looks[to].word);
        uniforms.shadow.value.set(shadow.x, shadow.y, shadow.radius);
        uniforms.progress.value = progress;
        uniforms.time.value = time;
      },
    };
  }

  Object.assign(HalvardScene, { createBackdrop });
})();
