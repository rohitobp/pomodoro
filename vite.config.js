import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' → el build funciona en cualquier carpeta de tu servidor
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    // en desarrollo, el historial se guarda en datos/historial.json a través de server.js
    proxy: { '/api': 'http://localhost:3000' },
  },
});
