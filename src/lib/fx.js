import confetti from 'canvas-confetti';

const COLORS = ['#f5c542', '#ff6b5b', '#fff4e0', '#ffd969'];
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function burst() {
  if (reduced()) return;
  confetti({ particleCount: 90, spread: 75, startVelocity: 45, origin: { y: 0.55 }, colors: COLORS, disableForReducedMotion: true });
}

export function celebrate() {
  if (reduced()) return;
  const end = Date.now() + 1800;
  (function frame() {
    confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: COLORS });
    confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: COLORS });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
