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

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const dir = u0.clone().slerp(u1, t).normalize();
    const lift = peakAltitude * Math.sin(Math.PI * t);
    const r = baseRadius * (1 + lift);
    points.push(dir.multiplyScalar(r));
  }

  return points;
}

export function angularDistanceDeg(a, b) {
  const v1 = latLngToVector3(a.latitude, a.longitude, 1);
  const v2 = latLngToVector3(b.latitude, b.longitude, 1);
  return (v1.angleTo(v2) * 180) / Math.PI;
}
