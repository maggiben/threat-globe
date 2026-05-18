import * as THREE from 'three';
import { Tween } from '@tweenjs/tween.js';

import * as Utils from '../common/Utils';
import * as Materials from './Materials';
import Ellipse from '../common/Ellipse';
import Algebra from '../common/Algebra';


export const donut = function () {
  const geometry = new THREE.TorusGeometry(2, 0.5, 48, 48)
  const mesh = new THREE.Mesh(geometry, Materials.createDonutMaterial());
  mesh.name = 'donut';
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
};

export const floor = function (width, height) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(geometry, Materials.gloss);
  mesh.name = 'floor';
  mesh.position.set(0, -2.5, 0);
  mesh.rotation.set(0, 0, 0);
  mesh.rotation.x = Algebra.de2ra(90);
  mesh.receiveShadow = true;
  return mesh;
};

export const tube = function (radius, segments = 25) {
  const path = new Ellipse(radius, radius);
  // params
  const pathSegments = segments;
  const tubeRadius = 0.05;
  const radiusSegments = 16;
  const closed = true;

  const geometry = new THREE.TubeGeometry(path, pathSegments, tubeRadius, radiusSegments, closed);
  const material = new THREE.MeshPhongMaterial({
    color: 0xFFFF00,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'tube';
  return mesh;
}

export const ball = function (envMap) {
  const geometry = new THREE.SphereGeometry( 1, 32, 32 );
  const mesh = new THREE.Mesh(geometry, Materials.mirror(envMap));
  mesh.name = 'demo';
  return mesh;
}

export const drawTiny = function (width, height, depth, position) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const loader = new THREE.TextureLoader();
  const texture = loader.load( '/images/uv.jpg' );
  const material    = new THREE.MeshBasicMaterial({
    color: 0xFFFFFF,
    map: texture
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.fromArray(position);
  return mesh;
}

export const glowBall = (
  path,
  tweenGroup,
  color = 0xff00ff
) => {

  const geometry = new THREE.SphereGeometry(0.5, 32, 32);
  const material = new THREE.MeshBasicMaterial({
    color
  });
  const sphere = new THREE.Mesh(geometry, material);
  const light = new THREE.PointLight(color, 4, 50);

  light.castShadow = true;
  light.add(sphere);

  new Tween(
    { position: 1 },
    tweenGroup
  )
    .to({ position: 0 }, 10000)
    .onUpdate(({ position }) => {

      Utils.moveTo(
        light,
        path,
        [0, 0, 1],
        position
      );

    })
    .repeat(Infinity)
    .start();

  return light;
};
