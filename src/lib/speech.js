// Browser speech recognition (Chrome, Edge, Safari). No API key needed.
const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSupported = Boolean(Recognition);

// Starts listening; returns a function that cancels.
export function listen({ onInterim, onFinal, onError, onEnd }) {
  const rec = new Recognition();
  rec.lang = navigator.language || 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = false;
  rec.onresult = (event) => {
    const result = event.results[event.results.length - 1];
    const alternatives = Array.from(result, (alt) => alt.transcript.trim()).filter(Boolean);
    if (result.isFinal) onFinal?.(alternatives);
    else onInterim?.(alternatives[0] ?? '');
  };
  rec.onerror = (event) => onError?.(event.error);
  rec.onend = () => onEnd?.();
  rec.start();
  return () => {
    rec.onresult = null;
    rec.onerror = null;
    rec.abort();
  };
}
