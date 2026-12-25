// Free image generation through Pollinations (no account or key).
// To use a different service, change buildImageUrl only.

const STYLE = ', colorful illustration, no text, no letters, no words, family friendly';

export function buildImageUrl(prompt, seed) {
  const full = prompt.trim().slice(0, 300) + STYLE;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(full)}?width=1024&height=768&nologo=true&seed=${seed}`;
}

// Resolves when the picture has loaded in this browser, rejects on error or timeout.
export function preloadImage(url, timeoutMs = 60000) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(() => {
      img.src = '';
      reject(new Error('timeout'));
    }, timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    img.onerror = () => {
      clearTimeout(timer);
      reject(new Error('error'));
    };
    img.src = url;
  });
}
