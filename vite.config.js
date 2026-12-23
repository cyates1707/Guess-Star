import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

// List the clue images that exist in public/clues, so the game can show
// titles that have a real image before the emoji-only ones. Add a file and
// rebuild (or restart `npm run dev`) and it is picked up automatically.
function clueFiles(dir = 'public/clues') {
  const found = [];
  const walk = (d) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(jpe?g|png|webp)$/i.test(name)) found.push(relative('public', p).split('\\').join('/'));
    }
  };
  try {
    walk(dir);
  } catch {
    /* no clues folder */
  }
  return found;
}

// Relative base so the build works at https://<user>.github.io/<repo>/
export default defineConfig({
  base: './',
  plugins: [react()],
  define: { __CLUE_FILES__: JSON.stringify(clueFiles()) },
});
