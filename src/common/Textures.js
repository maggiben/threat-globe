/* Texture Builder Library */

import * as THREE from 'three';
import * as TWEEN from 'tween';
import * as tooloud from 'tooloud';
import { Perlin } from './Noise';

const createCanvas = function (width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const imageData = context.getImageData(0, 0, width, height);
  return { canvas, context, imageData };
}

/* Noise fx */
const noise = function (width, height, amount = 100) {
  const { canvas, context, imageData } = createCanvas(width, height);
  for(let x = 0; x < width; x++ ){
    for(let y = 0; y < height; y++ ){
      context.fillStyle = 'hsl(0, 0%, ' + ( amount - ( Math.random() * 15 ) ) + '%)';
      context.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}


const fbm = function (perlin, x, y, octaves = 4) {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let max = 0;

  for (let o = 0; o < octaves; o++) {
    value += perlin.noise(x * frequency, y * frequency, 0) * amplitude;
    max += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }

  return value / max * 0.5 + 0.5;
};

const perlin = function (width, height) {
  const { canvas, context, imageData } = createCanvas(width, height);
  const perlin = new Perlin(Math.random() * 10000);

  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      const index = (i + j * width) * 4;
      const scale = 8;
      const x = scale * (i / width);
      const y = scale * (j / height);
      const v = Math.floor(255 * fbm(perlin, x, y));

      imageData.data[index + 0] = v;
      imageData.data[index + 1] = v;
      imageData.data[index + 2] = v;
      imageData.data[index + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
};

/* Holstein-style spots: layered noise, hard threshold → black patches on white */
const cow = function (width, height) {
  const { canvas, context, imageData } = createCanvas(width, height);
  const perlin = new Perlin(Math.random() * 10000);
  const scale = 3 + Math.random() * 2;
  // Low noise → black spot; high noise → white hide (~30–45% black)
  const threshold = 0.38 + Math.random() * 0.12;

  for (let i = 0; i < width; i++) {
    for (let j = 0; j < height; j++) {
      const index = (i + j * width) * 4;
      const x = scale * (i / width);
      const y = scale * (j / height);
      const n = fbm(perlin, x, y);
      const v = n < threshold ? 0 : 255;

      imageData.data[index + 0] = v;
      imageData.data[index + 1] = v;
      imageData.data[index + 2] = v;
      imageData.data[index + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
};

const worley = function (width, height, amount = 100) {
  const { canvas, context, imageData } = createCanvas(width, height);
  tooloud.default.Worley.setSeed(Math.floor(Math.random() * 10000));

  for(let x = 0; x < width; x++ ){
    for(let y = 0; y < height; y++ ){
      let index = (x + y * width) * 4;
      // In one go:
      let x = 15 * (x / width),
          y = 5 * (y / height),         // You can use different scale values for each coordinate
          z = 0;

      let n = tooloud.default.Worley.Euclidean(x, y, z);
      imageData.data[index + 0] = Math.floor(255 * n[0]);
      imageData.data[index + 1] = Math.floor(255 * n[0]);
      imageData.data[index + 2] = Math.floor(255 * n[0]);
      imageData.data[index + 3] = 255;
    }
  }

  context.putImageData(imageData, 0, 0);
  return canvas;
}

export const generators = {
  noise,
  perlin,
  cow,
  worley
};

export const proceduralTexture = function (generator, ...options) {
  const texture = new THREE.CanvasTexture(generators[generator](...options));
  texture.anisotropy = 2;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}


