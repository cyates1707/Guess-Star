const KEY = 'guesstar.settings.v1';

export const TIMER_OPTIONS = [10, 15, 20, 30, 45, 60];
export const ROUNDS = 10;

export const DEFAULT_SETTINGS = {
  timer: 15,
  voice: true,
  sound: true,
  announcer: true,
  players: ['Player 1', 'Player 2'],
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage unavailable (private mode); settings last for this session */
  }
}
