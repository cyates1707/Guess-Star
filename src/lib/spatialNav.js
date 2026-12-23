import { sfx } from './sound.js';

// Arrow-key focus movement between elements marked [data-nav], so the whole
// game works with a TV remote's D-pad and OK (Enter) button.

const OPPOSITE_AXIS_WEIGHT = 3;

function isVisible(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function center(r) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function findNext(from, dir, candidates) {
  const a = from.getBoundingClientRect();
  const ac = center(a);
  let best = null;
  let bestScore = Infinity;
  for (const el of candidates) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const bc = center(b);
    let main;
    let cross;
    if (dir === 'up') { main = a.top - b.bottom; cross = Math.abs(ac.x - bc.x); if (bc.y >= ac.y) continue; }
    if (dir === 'down') { main = b.top - a.bottom; cross = Math.abs(ac.x - bc.x); if (bc.y <= ac.y) continue; }
    if (dir === 'left') { main = a.left - b.right; cross = Math.abs(ac.y - bc.y); if (bc.x >= ac.x) continue; }
    if (dir === 'right') { main = b.left - a.right; cross = Math.abs(ac.y - bc.y); if (bc.x <= ac.x) continue; }
    const score = Math.max(0, main) + cross * OPPOSITE_AXIS_WEIGHT;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  return best;
}

const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

export function installSpatialNav() {
  const onKey = (event) => {
    const dir = KEYS[event.key];
    if (!dir || event.altKey || event.ctrlKey || event.metaKey) return;
    const active = document.activeElement;

    // Inside a text field the arrows move the caret until it reaches an edge.
    if (active?.tagName === 'INPUT' && (dir === 'left' || dir === 'right')) {
      const { selectionStart: s, selectionEnd: e, value } = active;
      if (s !== e) return;
      if (dir === 'left' && s > 0) return;
      if (dir === 'right' && s < value.length) return;
    }
    if (active?.tagName === 'TEXTAREA') {
      const { selectionStart: s, selectionEnd: e, value } = active;
      if (s !== e) return;
      if ((dir === 'left' || dir === 'up') && s > 0) return;
      if ((dir === 'right' || dir === 'down') && s < value.length) return;
    }

    const scope = document.querySelector('[data-nav-scope]') || document; // an open dialog traps focus
    const candidates = [...scope.querySelectorAll('[data-nav]:not([disabled])')].filter(isVisible);
    if (!candidates.length) return;
    event.preventDefault();
    if (!active || !candidates.includes(active)) {
      candidates[0].focus();
      return;
    }
    const next = findNext(active, dir, candidates);
    if (next) {
      sfx.move();
      next.focus();
      next.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

// TV "Back" keys: Escape, Backspace (outside inputs), Tizen 10009, webOS 461.
export function isBackKey(event) {
  if (event.key === 'Escape' || event.key === 'GoBack' || event.key === 'BrowserBack') return true;
  if (event.keyCode === 10009 || event.keyCode === 461) return true;
  return event.key === 'Backspace' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
}
