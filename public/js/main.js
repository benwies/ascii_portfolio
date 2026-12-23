import { createPond } from './pond/pond.js';
import { createNavigation } from './navigation.js';
import { createNetwork } from './homelab/network.js';

const network = createNetwork(document.getElementById('net'));
let current = null;
let pond;

const navigation = createNavigation({
  onPress: (index, down) => pond.press(index, down),
  onChange(id) {
    current = id;
    pond.showSection(id);
    if (id === 'homelab') requestAnimationFrame(network.paint);
  },
});
pond = createPond(document.getElementById('c'), document.getElementById('t'), { onLayout: navigation.placePads });
pond.start();
const hint = document.querySelector('.hint');
hint.addEventListener('click', () => hint.remove());

addEventListener('resize', () => { if (current === 'homelab') network.paint(); });
