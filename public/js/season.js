/**
 * Night and winter. Both follow the clock and calendar of the visitor's own
 * time zone, until one of the two small buttons is tapped. The browser keeps
 * that choice. Switching back to what the clock says makes it automatic again.
 */

/** Rough sunrise and sunset in central Europe, local hours, January first. */
const SUN = [
  [8, 16.7], [7.4, 17.5], [6.5, 18.3], [6.4, 20.2], [5.6, 20.9], [5.2, 21.3],
  [5.5, 21.2], [6.2, 20.4], [6.9, 19.4], [7.7, 18.3], [7.2, 16.6], [7.9, 16.3],
];

const isNight = (now) => {
  const [rise, set] = SUN[now.getMonth()];
  const hour = now.getHours() + now.getMinutes() / 60;
  return hour < rise || hour >= set;
};

const isWinter = (now) => [11, 0, 1].includes(now.getMonth()); // December to February

const KEY = 'pond-look';
const rules = { night: isNight, winter: isWinter };

// storage can be blocked or hold something else, then everything stays automatic
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Object.fromEntries(Object.keys(rules).filter((name) => typeof saved?.[name] === 'boolean').map((name) => [name, saved[name]]));
  } catch {
    return {};
  }
}

function save(chosen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(chosen));
  } catch {
    // private windows may refuse, the choice then lasts until reload
  }
}

export function createSeason(box, onChange) {
  const chosen = load(); // what the visitor switched by hand

  function apply() {
    const now = new Date();
    const season = {};
    for (const button of box.children) {
      const name = button.dataset.t;
      season[name] = chosen[name] ?? rules[name](now);
      button.setAttribute('aria-pressed', String(season[name]));
    }
    onChange(season);
  }

  box.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const name = button.dataset.t;
    const wanted = button.getAttribute('aria-pressed') !== 'true';
    if (wanted === rules[name](new Date())) delete chosen[name];
    else chosen[name] = wanted;
    save(chosen);
    apply();
  });
  setInterval(apply, 60_000);
  apply();
}
