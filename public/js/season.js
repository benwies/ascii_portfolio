/**
 * Night and winter. Both follow the clock and calendar of the visitor's own
 * time zone, until one of the two small buttons is tapped. A reload goes back
 * to automatic.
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

export function createSeason(box, onChange) {
  const chosen = {}; // what the visitor switched by hand
  const rules = { night: isNight, winter: isWinter };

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
    chosen[button.dataset.t] = button.getAttribute('aria-pressed') !== 'true';
    apply();
  });
  setInterval(apply, 60_000);
  apply();
}
