import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { getReleaseConfig } from './release.config.mjs';

const { site, base, outDir } = getReleaseConfig();
export default defineConfig({
  site,
  base,
  output: 'static',
  outDir,
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
