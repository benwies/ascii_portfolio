/** Opens and closes the sections. Only known ids are ever accepted. */
import { PADS, WIDE } from './config.js';
import { paintLabel } from './label.js';

const PRESS_MS = 180; // the pad sinks before its section opens

export function createNavigation({ onChange, onPress }) {
  const ids = PADS.map(([id]) => id);
  const sections = ids.map((id) => document.getElementById(id));
  const back = document.querySelector('.x');
  const tabs = document.getElementById('tabs');
  const nav = document.getElementById('nav');

  let opening = 0;

  function show(id) {
    clearTimeout(opening);
    opening = 0;
    const open = ids.includes(id) ? id : null;
    for (const section of sections) section.hidden = section.id !== open;
    back.hidden = tabs.hidden = !open;
    for (const tab of tabs.children) tab.setAttribute('aria-current', String(tab.dataset.s === open));
    document.body.classList.toggle('reading', Boolean(open));
    if (open) {
      const section = document.getElementById(open);
      for (const scroller of [section, ...section.querySelectorAll('.story, #net')]) scroller.scrollTop = 0;
    }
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
  const padButtons = ids.map((id, i) => {
    const pad = button('pad', '', () => {
      if (opening) return;
      onPress(i, true);
      pad.classList.add('pressing');
      opening = setTimeout(() => {
        pad.classList.remove('pressing');
        show(id);
      }, PRESS_MS);
    });
    // the name is painted in the same dashes as the headline, the label keeps it readable for screen readers
    pad.setAttribute('aria-label', id);
    const name = document.createElement('canvas');
    name.setAttribute('aria-hidden', 'true');
    pad.append(name);
    pad.addEventListener('pointerdown', () => onPress(i, true));
    // finger or mouse moved away without a click: let the pad come up again
    for (const type of ['pointerleave', 'pointercancel']) {
      pad.addEventListener(type, () => { if (!opening) onPress(i, false); });
    }
    return pad;
  });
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
      padButtons.forEach((button, i) => paintLabel(button.firstChild, ids[i], innerWidth >= WIDE ? 3 : 2.5));
      pads.forEach((pad, i) => Object.assign(padButtons[i].style, {
        left: `${pad.x}px`,
        top: `${pad.y - pad.r}px`,
        width: `${pad.r * 2}px`,
        height: `${pad.r * 2 + 30}px`,
      }));
    },
  };
}
