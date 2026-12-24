/* Studio light: two tall softboxes, one overhead, and dark walls so the glass gets an edge. */
(() => {
  // Brightness above 1 makes a box act as a light in the environment map.
  const PANELS = [
    { brightness: 9, position: [-7, 2, 4], size: [0.3, 9, 3] }, // left softbox
    { brightness: 5, position: [7, 1, 2], size: [0.3, 7, 2] }, // right softbox
    { brightness: 6, position: [0, 8, 1], size: [8, 0.3, 4] }, // overhead
    { brightness: 0.02, position: [9, 0, -5], size: [0.3, 18, 6] }, // right wall
    { brightness: 0.02, position: [-9, 0, -5], size: [0.3, 18, 6] }, // left wall
    { brightness: 0.05, position: [0, -9, 0], size: [18, 0.3, 18] }, // floor
  ];

  const grey = (brightness) => new THREE.Color(brightness, brightness, brightness);

  function createBox(color, position, size) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshBasicMaterial({ color }),
    );
    mesh.position.set(...position);
    return mesh;
  }

  /** Lights the scene and returns the key light, which changes with each perfume. */
  function addStudioLighting(renderer, scene) {
    const studio = new THREE.Scene();
    const room = createBox('#4b5052', [0, 0, 0], [20, 20, 20]);
    room.material.side = THREE.BackSide;
    studio.add(room);
    for (const { brightness, position, size } of PANELS) {
      studio.add(createBox(grey(brightness), position, size));
    }

    const generator = new THREE.PMREMGenerator(renderer);
    scene.environment = generator.fromScene(studio, 0.02).texture;
    generator.dispose();

    const keyLight = new THREE.DirectionalLight('#fff', 2.2);
    keyLight.position.set(-4, 5, 6);
    scene.add(keyLight);
    return keyLight;
  }

  Object.assign(HalvardScene, { addStudioLighting });
})();
