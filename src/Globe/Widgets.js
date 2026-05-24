import * as THREE from 'three';
import { Tween, Easing } from '@tweenjs/tween.js';
import { GLOBE_COLORS } from './Maps';

const SPRITE = '/images/circle.png';

class Topu {
  constructor(options) {
    const defaults = {
      radius: 500,
      color: GLOBE_COLORS.land,
    };

    this.options = Object.assign({}, defaults, options);
    const geometry = new THREE.IcosahedronGeometry(this.options.radius, 2);
    const mesh = this.mesh(geometry, this.options.color);
    const points = this.points(geometry, this.options.color);

    this.elements = new THREE.Group();
    this.elements.add(mesh);
    this.elements.add(points);
  }

  mesh(geometry, color) {
    const material = new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.07,
      depthWrite: false,
    });
    return new THREE.Mesh(geometry, material);
  }

  points(geometry, color) {
    const material = new THREE.PointsMaterial({
      color,
      size: 8,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.03,
    });
    return new THREE.Points(geometry, material);
  }
}

export default class Widgets {
  constructor(options) {
    const defaults = { radius: 500 };
    this.options = Object.assign({}, defaults, options);

    const core = this.core(this.options.radius);
    const ticks = this.ticks(this.options.radius, 15, 60);
    const topu = new Topu(this.options);

    this.elements = new THREE.Group();
    this.elements.add(core);
    this.elements.add(ticks);
    this.elements.add(topu.elements);
  }

  core(radius, amount = 1800) {
    const vertices = [];
    for (let i = 0; i < amount; i++) {
      const spread = Math.random() * radius;
      const longitude = Math.PI - Math.random() * (2 * Math.PI);
      const latitude = Math.random() * Math.PI;

      vertices.push(
        spread * Math.cos(longitude) * Math.sin(latitude),
        spread * Math.sin(longitude) * Math.sin(latitude),
        spread * Math.cos(latitude)
      );
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));

    const loader = new THREE.TextureLoader();
    const material = new THREE.PointsMaterial({
      size: 12,
      map: loader.load(SPRITE),
      depthTest: false,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
    });
    material.color.setHSL(0.65, 0.0, 0.5);

    const points = new THREE.Points(geometry, material);
    points.scale.set(0.1, 0.1, 0.1);

    new Tween(material)
      .delay(500)
      .to({ opacity: 1 }, 4000)
      .easing(Easing.Quartic.Out)
      .start();

    new Tween(points.scale)
      .delay(200)
      .to({ x: 1, y: 1, z: 1 }, 2000)
      .easing(Easing.Quartic.Out)
      .start();

    return points;
  }

  ticks(radius, altitude, height, amount = 30) {
    const ticks = new THREE.Group();
    const lineRadius = radius + altitude;
    const material = new THREE.LineBasicMaterial({
      linewidth: 1,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
    });
    material.color.setHSL(0.65, 0.0, 1.0);

    for (let longitude = 2 * Math.PI; longitude >= Math.PI / amount; longitude -= Math.PI / amount) {
      const latitude = Math.PI / 2;

      const x = lineRadius * Math.cos(longitude) * Math.sin(latitude);
      const z = lineRadius * Math.sin(longitude) * Math.sin(latitude);
      const y = lineRadius * Math.cos(latitude);

      const xb = (lineRadius + height) * Math.cos(longitude) * Math.sin(latitude);
      const zb = (lineRadius + height) * Math.sin(longitude) * Math.sin(latitude);
      const yb = (lineRadius + height) * Math.cos(latitude);

      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(xb, yb, zb),
      ]);
      ticks.add(new THREE.Line(geometry, material));
    }

    new Tween(material)
      .to({ opacity: 0.5 }, 2000)
      .delay(1000)
      .easing(Easing.Quartic.Out)
      .start();

    return ticks;
  }
}
