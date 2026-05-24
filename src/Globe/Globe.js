import * as THREE from 'three';
import { update } from '@tweenjs/tween.js';
import Stage from '../common/Stage';
import Maps from './Maps';
import { fitPlanetToBackground } from './backgroundLayout';
import Widgets from './Widgets';
import AttackFeed from './AttackFeed';

/** Radians per ms — one full turn about every 15s */
const AUTO_ROTATE_SPEED = (Math.PI * 2) / 15_000;

export default class Globe {
  constructor(container, options = {}) {
    this.options = Object.assign(
      {
        view: {
          fullWidth: window.innerWidth,
          fullHeight: window.innerHeight,
          x: 0,
          y: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        },
        world: {
          radius: 500,
          width: 960,
          height: 480,
        },
      },
      options
    );

    this.container = container;
    this.scene = new THREE.Scene();
    this.animationId = null;

    this.stage = new Stage(container);
    this.stage.scene = this.scene;
    this.stats = this.stage.showStats();
    this.renderer = this.stage.createRenderer(this.options.view);
    this.renderer.setClearColor(0x000000, 0);
    this.camera = this.stage.createCamera(this.options.view);
    this.controls = this.stage.setupControls({ enableZoom: false });

    this.scene.add(new THREE.AmbientLight(0x63d0e9, 0.4));
    const keyLight = new THREE.DirectionalLight(0x63d0e9, 0.85);
    keyLight.position.set(600, 300, 800);
    this.scene.add(keyLight);

    this.world = new THREE.Group();
    this.planet = new THREE.Group();
    this.world.add(this.planet);
    this.world.rotation.z = 0.465;
    this.world.rotation.x = 0.3;
    this.scene.add(this.world);

    container.appendChild(this.renderer.domElement);
    this.bindResize();

    this.maps = new Maps(this.options.world);
    this.ready = this.initPlanet();
  }

  async initPlanet() {
    try {
      await this.maps.buildMap(this.planet);
    } catch (err) {
      console.error(err);
    }

    const widgets = new Widgets({ ...this.options.world });
    this.planet.add(widgets.elements);

    this.attackFeed = new AttackFeed(this.planet, {
      radius: this.options.world.radius,
    });

    this.fitToBackground();
    this.attackFeed.start();
    this.animate();
  }

  fitToBackground() {
    const { width, height } = this.options.view;
    fitPlanetToBackground(
      this.planet,
      this.camera,
      this.controls,
      width,
      height,
      this.options.world.radius
    );
  }

  bindResize() {
    const onResize = () => {
      this.options.view.width = window.innerWidth;
      this.options.view.height = window.innerHeight;
      this.options.view.fullWidth = window.innerWidth;
      this.options.view.fullHeight = window.innerHeight;
      this.stage.onResize(this.options.view);
      this.fitToBackground();
      this.attackFeed?.onGlobeResized();
    };
    window.addEventListener('resize', onResize);
  }

  animate() {
    if (this.animationId != null) return;

    const { scene, camera, renderer, stats, planet, controls } = this;
    let lastTime = performance.now();

    const loop = (time) => {
      this.animationId = requestAnimationFrame(loop);

      const deltaMs = Math.min(50, Math.max(0, time - lastTime));
      lastTime = time;

      try {
        stats.update();
        planet.rotation.y += AUTO_ROTATE_SPEED * deltaMs;
        update(time);
        this.attackFeed?.tick(deltaMs);
        controls.update();
        renderer.render(scene, camera);
      } catch (err) {
        console.error('Render loop error:', err);
      }
    };

    this.animationId = requestAnimationFrame(loop);
  }
}
