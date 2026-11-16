import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react-map-gl/mapbox': path.resolve(__dirname, 'node_modules/react-map-gl/dist/mapbox.js'),
      'react-map-gl': path.resolve(__dirname, 'node_modules/react-map-gl/dist/mapbox.js'),
    }
  },
  optimizeDeps: {
    include: ['react-map-gl', 'react-map-gl/mapbox', 'mapbox-gl'],
  },
  build: {
    target: 'esnext',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-mapbox': ['mapbox-gl', 'react-map-gl'],
          'vendor-mantine': ['@mantine/core', '@mantine/hooks'],
          'vendor-icons': ['@tabler/icons-react'],
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
