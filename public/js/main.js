import { paintPostcard } from './postcard.js';
import { createPond } from './pond/pond.js';
import { createNavigation } from './navigation.js';
import { createNetwork } from './homelab/network.js';
import { createSeason } from './season.js';

const network = createNetwork(document.getElementById('net'));
const hint = document.querySelector('.hint');
let current = null;
let pond;

const navigation = createNavigation({
  onPress(index, down) {
    // on phones the note goes away for good as soon as a leaf is touched
    if (down && innerWidth <= 700) hint.remove();
    pond.press(index, down);
  },
  onChange(id) {
    current = id;
    pond.showSection(id);
    if (id === 'homelab') requestAnimationFrame(network.paint);
  },
});
pond = createPond(document.getElementById('c'), document.getElementById('t'), { onLayout: navigation.placePads });
pond.start();
createSeason(document.querySelector('.toggles'), pond.setSeason);
hint.addEventListener('click', () => hint.remove());

let repaint = 0;
addEventListener('resize', () => {
  clearTimeout(repaint);
  repaint = setTimeout(() => { if (current === 'homelab') network.paint(); }, 150);
});

// the tab calls you back while you are away
const title = document.title;
document.addEventListener('visibilitychange', () => {
  document.title = document.hidden ? 'the fish miss you ><>' : title;
});

// a hello for whoever opens the developer tools
console.log(String.raw`
     /\_/\
    ( o.o )     curious? me too.
     > ^ <
`);

paintPostcard(document.querySelector('.postcard canvas'));
