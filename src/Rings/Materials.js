import * as THREE from 'three';
import { proceduralTexture } from '../common/Textures';

const glossMaterial = function () {
  const texture = new THREE.TextureLoader().load('/images/metal2b.jpg');
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.multiplyScalar( 24 );
  texture.anisotropy = 16;

  const material = new THREE.MeshPhongMaterial({
    color: 0xFFFFFF,
    side: THREE.DoubleSide,
    specular: 0x111111,
    shininess: 200,
    flatShading: true,
    map: texture,
    specularMap: texture,
    bumpMap: texture,
    bumpScale: 0.01
  });

  material.name = 'gloss';
  // material.color.setHSL( 0.1, 0.25, 0.25 );
  // material.specular.setHSL( 0, 0, 0.1 );
  return material;
}

const createDonutMaterial = function () {
  const bump = proceduralTexture('noise', 512, 512, 75);
  const spots = proceduralTexture('cow', 128, 128);

  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  spots.wrapS = spots.wrapT = THREE.RepeatWrapping;

  bump.repeat.set(Math.random() * 124, Math.random() * 124);
  spots.repeat.set(2 + Math.random() * 2, 2 + Math.random() * 2);
  bump.offset.set(Math.random() * 10, Math.random() * 10);
  spots.offset.set(Math.random() * 10, Math.random() * 10);

  bump.colorSpace = THREE.NoColorSpace;
  spots.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    side: THREE.DoubleSide,
    map: spots,
    roughness: 0.45,
    metalness: 0.05,
    bumpMap: bump,
    bumpScale: 0.008
  });

  material.name = 'donut';

  return material;
};

const mirrorMaterial = function (envMap) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xFFFFFF,
    envMap: envMap,
    name: 'mirror'
  });
  return material;
}

export const skyBox = function () {
  // define path and box sides images
  const skybox = new THREE.CubeTextureLoader()
  .setPath('/images/skybox/')
  .load([
    'sbox_px.jpg',
    'sbox_nx.jpg',
    'sbox_py.jpg',
    'sbox_ny.jpg',
    'sbox_pz.jpg',
    'sbox_nz.jpg'
  ]);
  skybox.format = THREE.RGBFormat;
  return skybox;
}

/* Materials */
export const simplify = function (container) {
  if (container.children.length) {
    return container.children.forEach(simplify);
  }
  if (container.type === 'Mesh') {
    container.material.wireframe = true;
    container.material.needsUpdate = true;
  }
}
export const mirror = mirrorMaterial;
export { createDonutMaterial };
export const donut = createDonutMaterial();
export const bump = proceduralTexture('noise', 512, 512, 75);
export const roughness = proceduralTexture('perlin', 128, 128, 75);

/* Materials */
export const gloss = glossMaterial();
export const phong = new THREE.MeshPhongMaterial({
  color: 0xFFFFFF,
  side: THREE.DoubleSide,
  specular: 0x009900,
  shininess: 1,
  flatShading: true
});
