/** Opens and closes the sections. Only known ids are ever accepted. */
import { PADS } from './config.js';

export function createNavigation({ onChange }) {
  const ids = PADS.map(([id]) => id);
  const sections = ids.map((id) => document.getElementById(id));
  const back = document.querySelector('.x');
  const tabs = document.getElementById('tabs');
  const nav = document.getElementById('nav');

  function show(id) {
    const open = ids.includes(id) ? id : null;
    for (const section of sections) section.hidden = section.id !== open;
    back.hidden = tabs.hidden = !open;
    for (const tab of tabs.children) tab.setAttribute('aria-current', String(tab.dataset.s === open));
    document.body.classList.toggle('reading', Boolean(open));
    if (open) document.getElementById(open).scrollTop = 0;
    onChange(open);
  }

  const button = (className, text, action) => {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = className;
    node.textContent = text;
    node.addEventListener('click', action);
    return node;
  };
  const padButtons = ids.map((id) => button('pad', id, () => show(id)));
  nav.append(...padButtons);
  tabs.append(...ids.map((id) => {
    const tab = button('', id, () => show(id));
    tab.dataset.s = id;
    return tab;
  }));
  back.addEventListener('click', () => show(null));
  addEventListener('keydown', (event) => { if (event.key === 'Escape') show(null); });

  return {
    /** Moves the invisible pad buttons over the painted lily pads. */
    placePads(pads) {
      pads.forEach((pad, i) => Object.assign(padButtons[i].style, {
        left: `${pad.x}px`,
        top: `${pad.y - pad.r}px`,
        width: `${pad.r * 2}px`,
        height: `${pad.r * 2 + 26}px`,
      }));
    },
  };
}
