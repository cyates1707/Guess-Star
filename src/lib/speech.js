// Browser speech recognition (Chrome, Edge, Safari). No API key needed.
const Recognition =
  typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

export const speechSupported = Boolean(Recognition);

// Listens continuously; reports each phrase's alternatives as they arrive.
// Returns a function that stops listening.
export function listen({ onSpeech, onError, onEnd }) {
  const rec = new Recognition();
  rec.lang = navigator.language || 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 5;
  rec.continuous = true;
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
  return () => {
    rec.onresult = null;
    rec.onerror = null;
    rec.onend = null;
    rec.abort();
  };
}
