import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

const basePath = process.env.BASE_PATH ?? '/how-to-live-better-vi';

export default defineConfig({
  site: 'https://tackelua.github.io',
  base: basePath,
  output: 'static',
  trailingSlash: 'ignore',
  vite: {
    plugins: [tailwindcss()],
  },
});
