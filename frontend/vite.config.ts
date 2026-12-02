import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react_vendor: ['react', 'react-dom', 'react-router-dom'],
          three_vendor: ['three', '@react-three/fiber', '@react-three/drei'],
          motion_vendor: ['framer-motion', 'gsap'],
          charts_vendor: ['recharts'],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
      '/reports': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
    },
  },
});
