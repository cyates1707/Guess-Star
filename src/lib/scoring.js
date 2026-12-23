export const BASE_POINTS = 100;
export const MAX_SPEED_BONUS = 100;
export const WRONG_PENALTY = 10;

// Correct: 100 base + up to 100 speed bonus scaled by time left.
export function correctPoints(secondsLeft, totalSeconds) {
  const ratio = Math.max(0, Math.min(1, secondsLeft / totalSeconds));
  return BASE_POINTS + Math.round(MAX_SPEED_BONUS * ratio);
}
