import * as THREE from 'three';

/** Same shell as Maps.js point cloud (radius + offset) */
export const SURFACE_OFFSET = 2;

/**
 * Geographic lat/lng → point on globe (matches Maps.js / Marker.js).
 */
export function latLngToVector3(latitude, longitude, radius) {
  const curLat = ((90 - latitude) * Math.PI) / 180;
  const curLong = ((180 - longitude) * Math.PI) / 180;
  const x = radius * Math.cos(curLong) * Math.sin(curLat);
  const z = radius * Math.sin(curLong) * Math.sin(curLat);
  const y = radius * Math.cos(curLat);
  return new THREE.Vector3(x, y, z);
}

export function surfaceRadius(baseRadius) {
  return baseRadius + SURFACE_OFFSET;
}

/** SLERP on the unit sphere (Vector3.slerp was removed in Three.js r152+) */
function slerpUnitVectors(u0, u1, t, target = new THREE.Vector3()) {
  const dot = Math.max(-1, Math.min(1, u0.dot(u1)));
  const theta = Math.acos(dot);
  if (theta < 1e-6) {
    return target.copy(u0).lerp(u1, t).normalize();
  }
  const sinTheta = Math.sin(theta);
  const a = Math.sin((1 - t) * theta) / sinTheta;
  const b = Math.sin(t * theta) / sinTheta;
  return target.set(
    a * u0.x + b * u1.x,
    a * u0.y + b * u1.y,
    a * u0.z + b * u1.z
  );
}

/** Great-circle arc hugging the sphere; slight lift at midpoint only */
export function greatCircleArcPoints(start, end, segments, peakAltitude = 0.07) {
  const u0 = start.clone().normalize();
  const u1 = end.clone().normalize();
  const angle = u0.angleTo(u1);
  if (angle < 0.001) {
    return [start.clone(), end.clone()];
  }

  const baseRadius = (start.length() + end.length()) * 0.5;
  const points = [];
  const dir = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    slerpUnitVectors(u0, u1, t, dir);
    const lift = peakAltitude * Math.sin(Math.PI * t);
    const r = baseRadius * (1 + lift);
    points.push(dir.clone().multiplyScalar(r));
  }

  return points;
}

export function angularDistanceDeg(a, b) {
  const v1 = latLngToVector3(a.latitude, a.longitude, 1);
  const v2 = latLngToVector3(b.latitude, b.longitude, 1);
  return (v1.angleTo(v2) * 180) / Math.PI;
}
