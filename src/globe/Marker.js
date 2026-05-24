import * as THREE from 'three';
import { Tween, Easing } from '@tweenjs/tween.js';
import Label from './Label';

export default class Marker {
  constructor(latitude, longitude, radius, caption) {
    const marker = new THREE.Group();
    const label = new Label(caption, latitude, longitude, radius);

    marker.add(this.rings(latitude, longitude, radius));
    marker.add(this.line(latitude, longitude, radius, 22.5));
    marker.add(this.sphere(latitude, longitude, radius, 20));
    marker.add(label);
    return marker;
  }

  sphere(latitude, longitude, radius, altitude = 0) {
    const sphere = new THREE.SphereGeometry(3, 16, 16);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.2,
    });

    const point = this.mapPoint(latitude, longitude, radius + altitude);
    const mesh = new THREE.Mesh(sphere, material);
    mesh.position.set(point.x, point.y, point.z);
    new Tween(material)
      .delay(200)
      .to({ opacity: 1 }, 1000)
      .easing(Easing.Quartic.Out)
      .repeat(Infinity)
      .yoyo(true)
      .start();

    return mesh;
  }

  line(latitude, longitude, radius, height = 25) {
    const material = new THREE.LineBasicMaterial({
      color: 0xffffff,
      linewidth: 1,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 1,
    });

    const coordsA = this.mapPoint(latitude, longitude, radius);
    const coordsB = this.mapPoint(latitude, longitude, radius + height);
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(coordsA.x, coordsA.y, coordsA.z),
      new THREE.Vector3(coordsB.x, coordsB.y, coordsB.z),
    ]);

    return new THREE.Line(geometry, material);
  }

  mapPoint(latitude, longitude, radius) {
    let curLat = 90 - latitude;
    let curLong = 180 - longitude;

    curLong *= Math.PI / 180;
    curLat *= Math.PI / 180;

    const x = radius * Math.cos(curLong) * Math.sin(curLat);
    const z = radius * Math.sin(curLong) * Math.sin(curLat);
    const y = radius * Math.cos(curLat);

    return { x, y, z };
  }

  drawRing(ctx, x, y, radius, border, opacity = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI, false);
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fill();
    ctx.lineWidth = border;
    ctx.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
    ctx.stroke();
  }

  makeTexture() {
    const me = this;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const texture = new THREE.Texture(canvas);

    const attributes = { opacity: 1, radius: 0, border: 8 };
    new Tween(attributes)
      .delay(200)
      .to({ opacity: 0, radius: 40, border: 1 }, 1000)
      .easing(Easing.Quartic.Out)
      .onUpdate(function () {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        me.drawRing(
          ctx,
          canvas.width / 2,
          canvas.height / 2,
          this.radius,
          this.border,
          this.opacity
        );
        texture.needsUpdate = true;
      })
      .repeat(Infinity)
      .start();

    return texture;
  }

  rings(latitude, longitude, radius, altitude = 0) {
    const geometry = new THREE.CircleGeometry(132, 8);
    geometry.applyMatrix4(
      new THREE.Matrix4().makeRotationFromEuler(
        new THREE.Euler(Math.PI / 2, Math.PI, 0)
      )
    );
    const material = new THREE.MeshBasicMaterial({
      map: this.makeTexture(),
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 1,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    const coords = this.mapPoint(latitude, longitude, radius + altitude);
    mesh.position.set(coords.x, coords.y, coords.z);
    mesh.lookAt(new THREE.Vector3(0, 0, 0));

    return mesh;
  }
}
