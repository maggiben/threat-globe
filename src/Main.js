import timesync from 'timesync';
import axios from 'axios';
import './Main.css'
// import Socket from 'Socket';

const params = (new URL(window.location)).searchParams;
const container = document.getElementById('stage');
const scene = params.get('scene');
const options = {
  view: {
    fullWidth: parseInt(params.get('fullWidth')) || window.innerWidth,
    fullHeight: parseInt(params.get('fullHeight')) || window.innerHeight,
    x: parseInt(params.get('x')) || 0,
    y: parseInt(params.get('y')) || 0,
    width: window.innerWidth,
    height: window.innerHeight,
  }
};

async function boot() {
  if (scene === 'globe') {
    try {
      const { default: Globe } = await import('./Globe/Globe');
      const globe = window.globe = new Globe(container, options);
      globe.animate();
      return;
    } catch (error) {
      console.error('Failed to start globe scene, falling back to rings.', error);
    }
  }

  const { default: Rings } = await import('./Rings/Rings');
  const rings = window.rings = new Rings(container, options);
  rings.animate();
}

boot();
