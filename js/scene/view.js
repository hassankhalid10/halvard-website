/* Camera constants shared by the scene modules. */
(() => {
  const FIELD_OF_VIEW = 28; // degrees
  const CAMERA_DISTANCE = 9;

  /** Half the visible height at a given distance from the camera. */
  const halfHeightAt = (distance) => distance * Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));

  Object.assign(HalvardScene, { FIELD_OF_VIEW, CAMERA_DISTANCE, halfHeightAt });
})();
