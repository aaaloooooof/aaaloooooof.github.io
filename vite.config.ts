import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Keep the renderer and its reusable math/geometry module separately cacheable.
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/stage/window/Bedroom.js')) return 'window-room';
          if (id.endsWith('/stage/letterPaper.ts')) return 'letter-materials';
          if (id.endsWith('/utils/domino-motion.json')) return 'domino-motion';
          if (id.endsWith('/three/build/three.core.js')) return 'three-core';
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer';
        },
      },
    },
  },
  plugins: [react(), tailwindcss()],
});
