import * as THREE from 'three';

/** Source photo public/images/background.jpg */
export const BACKGROUND_IMAGE = {
  width: 1920,
  height: 1200,
  globeCenter: { x: 0.5, y: 0.5 },
  globeRadius: 0.265,
};

export const CAMERA_DISTANCE = 1400;

export function getBackgroundCover(viewWidth, viewHeight) {
  const { width: iw, height: ih } = BACKGROUND_IMAGE;
  const scale = Math.max(viewWidth / iw, viewHeight / ih);
  const displayedW = iw * scale;
  const displayedH = ih * scale;
  return {
    offsetX: (viewWidth - displayedW) / 2,
    offsetY: (viewHeight - displayedH) / 2,
    displayedW,
    displayedH,
  };
}

function projectedRadiusPx(camera, worldRadius, distance, viewHeight) {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  return (worldRadius / distance) * viewHeight / (2 * Math.tan(vFov / 2));
}

/**
 * Scale and position the planet; sync camera + OrbitControls to the shifted center.
 */
export function fitPlanetToBackground(
  planet,
  camera,
  controls,
  viewWidth,
  viewHeight,
  baseRadius
) {
  const cover = getBackgroundCover(viewWidth, viewHeight);
  const { globeCenter, globeRadius } = BACKGROUND_IMAGE;

  const targetRadiusPx = globeRadius * cover.displayedH;
  const targetCenterX = cover.offsetX + globeCenter.x * cover.displayedW;
  const targetCenterY = cover.offsetY + globeCenter.y * cover.displayedH;

  const distance = CAMERA_DISTANCE;
  const baseRadiusPx = projectedRadiusPx(camera, baseRadius, distance, viewHeight);
  const scale = targetRadiusPx / baseRadiusPx;

  planet.scale.setScalar(scale);

  const screenDx = targetCenterX - viewWidth / 2;
  const screenDy = targetCenterY - viewHeight / 2;
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const vTan = Math.tan(vFov / 2);
  const aspect = viewWidth / viewHeight;

  const worldX = (screenDx * distance * 2 * vTan * aspect) / viewWidth;
  const worldY = (screenDy * distance * 2 * vTan) / viewHeight;

  planet.position.set(worldX, worldY, 0);

  const target = new THREE.Vector3(worldX, worldY, 0);
  camera.position.set(worldX, worldY, distance);
  controls.target.copy(target);
  controls.minDistance = distance;
  controls.maxDistance = distance;
  controls.update();

  return { scale, worldX, worldY, targetRadiusPx };
}
