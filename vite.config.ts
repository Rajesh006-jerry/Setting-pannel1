
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  base: '/Setting-pannel1/',
  test: {
    environment: 'jsdom'
  }
});
