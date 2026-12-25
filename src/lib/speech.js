// Browser speech recognition (Chrome, Edge, Safari). No API key needed.
const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSupported = Boolean(Recognition);

// Phones (Android Chrome especially) handle continuous recognition badly:
// it ends early, repeats phrases or never starts. There we listen one phrase
// at a time and the caller restarts it.
const isMobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

// Listens and reports each phrase's alternatives as they arrive.
// Returns a function that stops listening.
export function listen({ onStart, onSpeech, onError, onEnd }) {
  let rec;
  try {
    rec = new Recognition();
    rec.lang = navigator.language || 'en-US';
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = !isMobile;
    rec.onstart = () => onStart?.();
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alternatives = Array.from(result, (alt) => alt.transcript.trim()).filter(Boolean);
        if (alternatives.length) onSpeech?.(alternatives, result.isFinal);
      }
    };
    rec.onerror = (event) => onError?.(event.error);
    rec.onend = () => onEnd?.();
    rec.start();
  } catch (e) {
    setTimeout(() => onError?.(e?.name === 'NotAllowedError' ? 'not-allowed' : 'start-failed'), 0);
    return () => {};
  }
  return () => {
    rec.onstart = null;
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    try {
      rec.abort();
    } catch {
      /* already stopped */
    }
  };
}
