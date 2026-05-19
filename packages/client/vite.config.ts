import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      //'/api': 'http://localhost:3000',
      "/api": {
        target: "http://localhost:3000", // 转发到后端的3000端口
        changeOrigin: true,
      },
    },
  },
});
