import * as THREE from 'three';
import { Tween, update, Group }  from '@tweenjs/tween.js';
// import * as Debug from 'debug';
import throttle from 'lodash/throttle';

import Stage from '../common/Stage';
import Ellipse from '../common/Ellipse';
import Lights from '../common/Lights';
import { createCubeCameras, createPerspectiveCamera, setupControls } from '../common/Camera';
import GroupEx from '../common/GroupEx';
import * as Utils from '../common/Utils';
import * as Materials from './Materials';
import * as Actors from './Actors';
import Scenario from './Scenario.json';
import Sky from '../Shaders/SkyShader.js';

export default class Rings {

  constructor (element, options) {
    this.options = Object.assign({}, {
      view: {
        fullWidth: window.innerWidth,
        fullHeight: window.innerHeight,
        x: 0,
        y: 0,
        width: window.innerWidth,
        height: window.innerHeight
      },
      radius: 42,
      segments: 24
    }, options);

    this.tweenGroup = new Group();

    this.path = new Ellipse(this.options.radius, this.options.radius);

    this.groups = ['fixed', 'actors', 'cameras'].reduce(function (group, name) {
      group[name] = new GroupEx(name);
      return group;
    }, {});

    this.scene = window.scene = new THREE.Scene();
    const sky = new Sky();
    this.scene.add( sky.mesh );
    sky.update();
    // this.scene.background = Materials.skyBox();

    this.stage = new Stage(element);
    this.stats = this.stage.showStats();
    this.renderer = this.stage.createRenderer(this.options.view);
    this.renderer.setClearColor(0x101820);

    // this.stage.helpers(this.scene);

    /* Cameras */
    this.camera = createPerspectiveCamera(this.options.view);
    Utils.onWindowResized(this.renderer, this.camera);
    this.camera.position.set(0, 38, 8);
    this.camera.lookAt(this.scene.position);
    this.groups.cameras.add(this.camera);
    this.cubeCameras = createCubeCameras();
    this.groups.cameras.add(this.cubeCameras);

    this.scene.add(this.groups.cameras);

    /* Controls */
    // this.controls = this.stage.setupControls();
    this.controls = setupControls(this.camera, this.renderer);

    /* Static objects */
    // this.groups.fixed.add(Actors.tube(this.options.radius, this.options.segments));
    this.groups.fixed.add(Actors.floor(this.options.radius * 4, this.options.radius * 4));
    this.scene.add(this.groups.fixed);


    /* Lights */
    this.groups.lights = new Lights(Scenario.lights);
    this.groups.lights.add(new THREE.AmbientLight(0x404040, 0.7));
    // this.addCameraLight(this.groups.lights);
    this.scene.add(this.groups.lights);

    /* Actors */
    this.groups.actors.add(Actors.glowBall(this.path, this.tweenGroup));
    this.groups.actors.add(Utils.repeatObjectsAlongPath(Actors.donut, this.path, this.options.segments));
    this.scene.add(this.groups.actors);
    this.groups.actors.add(this.demo());

    const sun = this.groups.lights.getObjectByName('sun');
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;

    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 100;
    sun.shadow.camera.fov = 50;

    sun.position.copy(sky.getSunPosition());
    sun.target = this.groups.actors.getObjectByName('demo');

    // Materials.simplify(this.groups.actors);


    /* Animation */
    this.animateActors(this.path);

    element.appendChild(this.renderer.domElement);

    this.animate();
  }

  animateObjectsAlongPath (objects, path, offset) {
    console.log('animateObjectsAlongPath')
    const up = new THREE.Vector3(0, 0, 1);
    const axis = new THREE.Vector3();

    const moveCamera = Utils.translateFromPath(objects.camera, path, true);
    const moveCubeCamera_a = Utils.translateFromPath(objects.cube_a, path, false);
    const moveCubeCamera_b = Utils.translateFromPath(objects.cube_b, path, false);
    const moveDemo = Utils.translateFromPath(objects.demo, path, true);
    const moveLight = Utils.translateFromPath(objects.light, path, true);

    const tween = new Tween({ position: 1 }, this.tweenGroup)
      .to({ position: 0 }, 90000)
      .onUpdate(({ position }) => {
        const point_z = path.getPoint((position + 0.0001) % 1);

        moveCamera(position);
        moveCubeCamera_a(position);
        moveCubeCamera_b(position);
        // moveDemo((position - 0.010 + 1) % 1);

      })
      .repeat(Infinity)
      .start();
    return tween;
  }

  animateActors (path) {
    return this.animateObjectsAlongPath({
      camera: this.camera,
      cube_a: this.cubeCameras.getObjectByName('cubeCamera_a'),
      cube_b: this.cubeCameras.getObjectByName('cubeCamera_b'),
      demo: this.scene.getObjectByName('demo'),
      light: this.scene.getObjectByName('frontera')
    }, path);
  }

  demo () {
    const cubeCamera = this.cubeCameras.getObjectByType('CubeCamera');
    const geometry = new THREE.SphereGeometry( 1, 64, 64 );
    const mesh = new THREE.Mesh(geometry, Materials.mirror(cubeCamera.renderTarget.texture));
    mesh.name = 'demo';
    return mesh;
  }

  animate () {
    const {
      scene,
      camera,
      renderer,
      stats,
      controls,
      cubeCameras
    } = this;

    let count = 0;
    const demo = scene.getObjectByName('demo');
    const cubeCamera_a = cubeCameras.getObjectByName('cubeCamera_a');
    const cubeCamera_b = cubeCameras.getObjectByName('cubeCamera_b');

    function updateEnv () {
      demo.visible = false;
      // pingpong
      if ( count % 2 === 0 ) {
        demo.material.envMap = cubeCamera_a.renderTarget.texture;
        cubeCamera_b.update(renderer, scene);
      } else {
        demo.material.envMap = cubeCamera_b.renderTarget.texture;
        cubeCamera_a.update(renderer, scene);
      }
      count ++;
      demo.visible = true;
    }

    const render = (time) => {
      if (demo) {
        updateEnv();
      }
      this.tweenGroup.update(time);
      renderer.render(scene, camera);
      controls.update();
    }

    function loop(time) {
      stats.update();
      render(time);
      requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
  }
}

window.Rings = Rings



