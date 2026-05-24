import './Main.css';
import Globe from './Globe/Globe';

const params = new URL(window.location).searchParams;
const container = document.getElementById('stage');

const options = {
  view: {
    fullWidth: parseInt(params.get('fullWidth'), 10) || window.innerWidth,
    fullHeight: parseInt(params.get('fullHeight'), 10) || window.innerHeight,
    x: parseInt(params.get('x'), 10) || 0,
    y: parseInt(params.get('y'), 10) || 0,
    width: window.innerWidth,
    height: window.innerHeight,
  },
};

const globe = new Globe(container, options);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    globe.attackFeed?.stop();
    if (globe.animationId != null) {
      cancelAnimationFrame(globe.animationId);
    }
  });
}
