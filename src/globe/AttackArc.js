import * as THREE from 'three';
import { latLngToVector3, greatCircleArcPoints } from './geo';

export default class AttackArc {
  constructor({ source, destination, radius, color, duration = 2000 }) {
    this.color = color;
    this.duration = duration;
    this.elapsed = 0;
    this.finished = false;
    this.fadeElapsed = 0;
    this.fadeDuration = 1200;

    this.origin = latLngToVector3(source.latitude, source.longitude, radius);
    this.destination = latLngToVector3(
      destination.latitude,
      destination.longitude,
      radius
    );

    const dist = this.origin.distanceTo(this.destination);
    const segments = Math.max(32, Math.min(96, Math.floor(dist * 0.08)));
    this.points = greatCircleArcPoints(this.origin, this.destination, segments, 0.06);
    this.group = this.buildMesh(color, radius);
  }

  buildMesh(color, surfaceR) {
    const points = this.points;
    const positions = new Float32Array(points.length * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.material = new THREE.LineBasicMaterial({
      color,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
      depthWrite: false,
    });

    this.line = new THREE.Line(geometry, this.material);
    this.line.renderOrder = 3;
    this.geometry = geometry;
    this.positions = positions;

    const headSize = Math.max(2.5, surfaceR * 0.01);
    this.head = new THREE.Mesh(
      new THREE.SphereGeometry(headSize, 8, 8),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.head.renderOrder = 4;
    this.head.position.copy(points[0]);

    const group = new THREE.Group();
    group.add(this.line);
    group.add(this.head);
    this.writeLine(0);
    return group;
  }

  writeLine(progress) {
    const { points, positions } = this;
    const idx = Math.min(
      points.length - 1,
      Math.floor(progress * (points.length - 1))
    );

    for (let i = 0; i <= idx; i++) {
      positions[i * 3] = points[i].x;
      positions[i * 3 + 1] = points[i].y;
      positions[i * 3 + 2] = points[i].z;
    }
    for (let i = idx + 1; i < points.length; i++) {
      positions[i * 3] = points[idx].x;
      positions[i * 3 + 1] = points[idx].y;
      positions[i * 3 + 2] = points[idx].z;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.head.position.copy(points[idx]);
  }

  update(deltaMs) {
    if (this.finished) {
      this.fadeElapsed += deltaMs;
      const t = Math.min(1, this.fadeElapsed / this.fadeDuration);
      const opacity = 1 - t;
      this.material.opacity = opacity * 0.85;
      this.head.material.opacity = opacity;
      return this.fadeElapsed >= this.fadeDuration;
    }

    this.elapsed += deltaMs;
    const progress = Math.min(1, this.elapsed / this.duration);
    this.writeLine(progress);

    if (progress >= 1) {
      this.finished = true;
    }
    return false;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    this.geometry.dispose();
    this.material.dispose();
    this.head.geometry.dispose();
    this.head.material.dispose();
  }
}
