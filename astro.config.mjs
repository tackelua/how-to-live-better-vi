import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

const basePath = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site: 'https://live.githsoft.com',
  base: basePath,
  output: 'static',
  trailingSlash: 'ignore',
  vite: {
    plugins: [tailwindcss()],
  },
});
