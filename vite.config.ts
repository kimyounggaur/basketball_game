import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: { host: '0.0.0.0', port: 5173 },
  build: { chunkSizeWarningLimit: 900, rollupOptions: { output: { manualChunks: { three: ['three'], vendor: ['react', 'react-dom'] } } } },
});
