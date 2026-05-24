import * as THREE from 'three';
import { Tween, Easing } from '@tweenjs/tween.js';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import turf from 'turf';
import axios from 'axios';

/** Bundled TopoJSON (world-atlas 50m) — served from public/data/ */
export const ATLAS_URI = '/data/world-50m.json';

/** Shared palette for globe points, ocean shell, and scene background */
export const GLOBE_COLORS = {
  land: 0x63d0e9,
  border: 0x4ab8d4,
  ocean: 0x0a3843,
  background: 0x061820,
};

/** Subtle inner shell so land points (on the surface) stay visible */
export function createOceanSphere(radius) {
  const geometry = new THREE.SphereGeometry(radius - 4, 64, 64);
  const material = new THREE.MeshBasicMaterial({
    color: GLOBE_COLORS.ocean,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 0;
  return mesh;
}

export default class Maps {
  constructor(options = {}) {
    this.options = Object.assign(
      {
        radius: 500,
        width: 960,
        height: 480,
        landColor: GLOBE_COLORS.land,
        borderColor: GLOBE_COLORS.border,
        oceanColor: GLOBE_COLORS.ocean,
        uri: ATLAS_URI,
      },
      options
    );
    this.geometries = { land: null };
  }

  async buildMap(planet) {
    const response = await fetch(this.options.uri);
    if (!response.ok) {
      throw new Error(`Atlas failed to load: ${response.status} ${this.options.uri}`);
    }
    const atlas = await response.json();
    const land = this.makeLand(atlas, this.options);
    const countries = this.makeCountries(atlas, this.options);
    const { points, geometry, pointCount } = this.makeGlobe(land, countries, this.options);
    if (pointCount === 0) {
      throw new Error('Atlas produced zero land points — check projection/mask');
    }
    this.geometries.land = geometry;

    planet.add(createOceanSphere(this.options.radius));
    points.renderOrder = 2;
    planet.add(points);
    console.info(`Globe atlas: ${pointCount.toLocaleString()} land points`);
    return points;
  }

  makeProjectionContext({ width, height }) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    const projection = d3
      .geoEquirectangular()
      .scale(height / Math.PI)
      .translate([width / 2, height / 2]);
    const path = d3.geoPath(projection, context);
    return { context, path };
  }

  makeMapData(context) {
    const { width, height } = context.canvas;
    const data = Array(height)
      .fill(0)
      .map(() => Array(width).fill(0));
    const imageData = context.getImageData(0, 0, width, height);

    for (let row = 0; row < imageData.height; row++) {
      for (let col = 0; col < imageData.width; col++) {
        const R = imageData.data[(row * imageData.width + col) * 4 + 0];
        // 0 = land/border ink, 1 = ocean (numeric mask for strict equality checks)
        data[row][col] = R > 0 ? 0 : 1;
      }
    }

    return data;
  }

  makeLand(atlas, { width, height }) {
    const { context, path } = this.makeProjectionContext({ width, height });
    const landFeature = feature(atlas, atlas.objects.land);
    context.beginPath();
    context.fillStyle = '#F00';
    path(landFeature);
    context.fill();
    return this.makeMapData(context);
  }

  makeCountries(atlas, { width, height }) {
    const { context, path } = this.makeProjectionContext({ width, height });
    const countriesFeature = feature(atlas, atlas.objects.countries);
    context.beginPath();
    context.strokeStyle = '#F00';
    context.lineWidth = 0.5;
    path(countriesFeature);
    context.stroke();
    return this.makeMapData(context);
  }

  XYZtoPoint(x, y, z, radius) {
    const latitude = 90 - (Math.acos(y / radius) * 180) / Math.PI;
    const longitude = ((270 + (Math.atan2(x, z) * 180) / Math.PI) % 360) - 180;
    return turf.point([longitude, latitude]);
  }

  filter(geo, names) {
    const features = geo.features.filter(
      (f) => names.indexOf(f.properties.name.toLowerCase()) > -1
    );
    const [x, ...z] = features;
    return z.reduce((a, b) => turf.union(a, b), x);
  }

  async getRegions(regions) {
    const countries = await axios
      .get('https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json')
      .then((result) => result.data);
    return this.filter(countries, [].concat(regions));
  }

  async highlightRegions(regions, geometry, land, countries, options) {
    const { width, height, radius } = options;
    const region = await this.getRegions(regions);
    const colorAttr = geometry.getAttribute('color');
    const colorPoints = [];
    const highlight = new THREE.Color(GLOBE_COLORS.land);
    const dim = new THREE.Color(GLOBE_COLORS.border);

    let colorIndex = 0;
    let xIndex = 0;
    for (let longitude = 2 * Math.PI; longitude >= 0; longitude -= (2 * Math.PI) / width) {
      let yIndex = 0;
      for (let latitude = 0; latitude <= Math.PI; latitude += Math.PI / height) {
        if (land[yIndex][xIndex] === 0) {
          const x = radius * Math.cos(longitude) * Math.sin(latitude);
          const z = radius * Math.sin(longitude) * Math.sin(latitude);
          const y = radius * Math.cos(latitude);
          const point = this.XYZtoPoint(x, y, z, radius);

          const inRegion =
            countries &&
            countries[yIndex][xIndex] === 0 &&
            turf.inside(point, region);
          colorPoints.push({ index: colorIndex, inRegion });
          colorIndex++;
        }
        yIndex++;
      }
      xIndex++;
    }

    new Tween({ t: 0 })
      .to({ t: 1 }, 1200)
      .easing(Easing.Quartic.InOut)
      .onUpdate(function () {
        colorPoints.forEach(({ index, inRegion }) => {
          const c = inRegion ? highlight : dim;
          colorAttr.setXYZ(index, c.r * this.t, c.g * this.t, c.b * this.t);
        });
        colorAttr.needsUpdate = true;
      })
      .repeat(Infinity)
      .yoyo(true)
      .start();
  }

  makeGlobe(land, countries, options) {
    const { width, height, radius, landColor, borderColor } = options;
    const material = new THREE.PointsMaterial({
      size: 6,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      sizeAttenuation: true,
      opacity: 0.95,
    });

    const positions = [];
    const colors = [];
    const landC = new THREE.Color(landColor);
    const borderC = new THREE.Color(borderColor);
    const surface = radius + 2;

    let xIndex = 0;
    for (let longitude = 2 * Math.PI; longitude >= 0; longitude -= (2 * Math.PI) / width) {
      let yIndex = 0;
      for (let latitude = 0; latitude <= Math.PI; latitude += Math.PI / height) {
        if (yIndex < height && xIndex < width && land[yIndex][xIndex] === 0) {
          const onBorder = countries && countries[yIndex][xIndex] === 0;
          const c = onBorder ? borderC : landC;
          positions.push(
            surface * Math.cos(longitude) * Math.sin(latitude),
            surface * Math.cos(latitude),
            surface * Math.sin(longitude) * Math.sin(latitude)
          );
          colors.push(c.r, c.g, c.b);
        }

        yIndex++;
      }
      xIndex++;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const points = new THREE.Points(geometry, material);
    return { points, geometry, pointCount: positions.length / 3 };
  }
}
