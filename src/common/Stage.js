import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAMERA_DISTANCE } from '../globe/backgroundLayout.js';

export class View {
  static createCamera({ fullWidth, fullHeight, x, y, width, height }) {
    const camera = new THREE.PerspectiveCamera(80, width / height, 1, 5000);
    camera.setViewOffset(fullWidth, fullHeight, x, y, width, height);
    camera.position.set(0, 0, CAMERA_DISTANCE);
    camera.lookAt(0, 0, 0);
    return camera;
  }
}

export default class Stage extends View {
  constructor() {
    super();
  }

  createRenderer({ width, height }) {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(width, height);
    this.renderer = renderer;
    return renderer;
  }

  showStats(option = 0) {
    const stats = new Stats();
    stats.showPanel(option);
    document.getElementById('stats').append(stats.domElement);
    return stats;
  }

  createCamera(...args) {
    this.camera = View.createCamera(...args);
    return this.camera;
  }

  setupControls({ enableZoom = false } = {}) {
    const { camera, renderer } = this;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.rotateSpeed = 0.5;
    controls.enableZoom = enableZoom;
    controls.enablePan = true;
    controls.panSpeed = 0.3;
    controls.minDistance = CAMERA_DISTANCE;
    controls.maxDistance = CAMERA_DISTANCE;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    return controls;
  }

  onResize(view) {
    const { width, height } = view;
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.setViewOffset(
      view.fullWidth,
      view.fullHeight,
      view.x,
      view.y,
      width,
      height
    );
    this.camera.updateProjectionMatrix();
  }
}
