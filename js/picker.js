/* Dropdown lists while the screen is drawn turned. A phone draws its own list upright, a quarter turn off the game, so
   then the game draws the list itself. The <select> stays where it is and hears 'change' as usual. */
import { el, screenEl } from './constants.js';
import { turned } from './view.js';

export function initPicker() {
  screenEl.addEventListener(
    'click',
    e => {
      const select = turned.matches && tapped(e);
      if (!select) return;
      e.preventDefault(); // or the label around it hands the tap on, and the phone's own list opens
      e.stopPropagation();
      open(select);
    },
    true
  );
  turned.addEventListener('change', close);
}

/* The <select> under a tap. It takes no touches itself while turned, so a tap on it lands on what holds it. */
function tapped({ target, clientX: x, clientY: y }) {
  const label = target.closest('label');
  if (label?.querySelector('select')) return label.querySelector('select');
  return [...target.querySelectorAll(':scope > select')].find(s => {
    const r = s.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  });
}

let shade = null;
function close() {
  shade?.remove();
  shade = null;
}

function open(select) {
  close();
  shade = el('div');
  shade.id = 'picker';
  shade.dataset.ui = '';
  const list = el('div', select.options.length > 6 ? 'many' : '');
  for (const o of select.options) {
    const b = el('button', o.value === select.value ? 'on' : '', o.textContent);
    b.type = 'button';
    b.addEventListener('click', () => {
      close();
      if (o.value === select.value) return;
      select.value = o.value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    list.appendChild(b);
  }
  shade.appendChild(list);
  shade.addEventListener('click', e => e.target === shade && close()); // a tap beside the list leaves it as it was
  screenEl.appendChild(shade);
}
