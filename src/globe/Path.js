import * as THREE from 'three';
import { Tween, Easing } from '@tweenjs/tween.js';
import { GLOBE_COLORS } from './Maps';

export default class Path {
  constructor(origin, destination, radius) {
    this.origin = this.mapPoint(origin.latitude, origin.longitude, radius);
    this.destination = this.mapPoint(
      destination.latitude,
      destination.longitude,
      radius
    );
    this.route = this.buildPath(this.origin, this.destination);
  }

  arc(beg, end) {
    const distance = beg.distanceTo(end);
    const mid = beg.clone().lerp(end, 0.5);
    const midLength = mid.length();

    mid.normalize();
    mid.multiplyScalar(midLength + distance * 0.5);

    const normal = new THREE.Vector3().subVectors(beg, end);
    normal.normalize();

    const distanceHalf = distance * 0.5;
    const begAnchor = beg;
    const midbegAnchor = mid.clone().add(normal.clone().multiplyScalar(distanceHalf));
    const midEndAnchor = mid.clone().add(normal.clone().multiplyScalar(-distanceHalf));
    const endAnchor = end;

    const splineCurveA = new THREE.CubicBezierCurve3(beg, begAnchor, midbegAnchor, mid);
    const splineCurveB = new THREE.CubicBezierCurve3(mid, midEndAnchor, endAnchor, end);

    const curve = new THREE.CurvePath();
    curve.add(splineCurveA);
    curve.add(splineCurveB);

    return new THREE.TubeGeometry(curve, 100, 2, 8, false);
  }

  bezierCurveBetween(start, end) {
    const distanceBetweenPoints = start.clone().sub(end).length();

    const mid = start.clone().lerp(end, 0.5);
    const midLength = mid.length();
    mid.normalize();
    mid.multiplyScalar(midLength + distanceBetweenPoints * 0.4);

    const normal = new THREE.Vector3().subVectors(start, end);
    normal.normalize();

    const anchorScalar = distanceBetweenPoints * 0.4;
    const startAnchor = start;
    const midStartAnchor = mid.clone().add(normal.clone().multiplyScalar(anchorScalar));
    const midEndAnchor = mid.clone().add(normal.clone().multiplyScalar(-anchorScalar));
    const endAnchor = end;

    const splineCurveA = new THREE.CubicBezierCurve3(
      start,
      startAnchor,
      midStartAnchor,
      mid
    );
    const splineCurveB = new THREE.CubicBezierCurve3(mid, midEndAnchor, endAnchor, end);

    const vertexCountDesired = Math.floor(distanceBetweenPoints * 0.02 + 60);
    let points = splineCurveA.getPoints(vertexCountDesired);
    points = points.splice(0, points.length - 1);
    points = points.concat(splineCurveB.getPoints(vertexCountDesired));
    return points;
  }

  buildPath(origin, destination) {
    const points = (this.points = this.bezierCurveBetween(origin, destination));
    const positions = new Float32Array(points.length * 3);
    const geometry = (this.geometry = new THREE.BufferGeometry());
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.LineBasicMaterial({
      linewidth: 4,
      color: GLOBE_COLORS.land,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 1,
    });

    const fillTo = (start, end, point) => {
      for (let i = start; i < end; i++) {
        positions[i * 3] = point.x;
        positions[i * 3 + 1] = point.y;
        positions[i * 3 + 2] = point.z;
      }
    };

    const line = new THREE.Line(geometry, material);

    new Tween({ amount: 0 })
      .to({ amount: points.length }, 5000)
      .onUpdate(function () {
        const amount = Math.floor(this.amount);
        for (let i = 0; i < amount; i++) {
          positions[i * 3] = points[i].x;
          positions[i * 3 + 1] = points[i].y;
          positions[i * 3 + 2] = points[i].z;
          fillTo(i, points.length, points[i]);
        }
        geometry.attributes.position.needsUpdate = true;
      })
      .easing(Easing.Quartic.Out)
      .delay(2000)
      .start();

    return line;
  }

  remove() {
    this.route.parent.remove(this.route);
    this.route.geometry.dispose();
    this.route.material.dispose();
  }

  mapPoint(latitude, longitude, radius) {
    let curLat = 90 - latitude;
    let curLong = 180 - longitude;

    curLong *= Math.PI / 180;
    curLat *= Math.PI / 180;

    const x = radius * Math.cos(curLong) * Math.sin(curLat);
    const z = radius * Math.sin(curLong) * Math.sin(curLat);
    const y = radius * Math.cos(curLat);

    return new THREE.Vector3(x, y, z);
  }
}
