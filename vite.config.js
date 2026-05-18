import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      tween: path.resolve(__dirname, 'src/common/tweenCompat.js')
    }
  },
  optimizeDeps: {
    entries: ['index.html']
  }
});
