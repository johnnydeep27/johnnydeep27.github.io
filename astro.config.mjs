import { defineConfig } from 'astro/config';
import { copyFile, mkdir } from 'node:fs/promises';
import tailwindcss from '@tailwindcss/vite';
import { getReleaseConfig } from './release.config.mjs';

const { site, base, outDir, target, localInquiry } = getReleaseConfig();
const netlify = target === 'netlify';
export default defineConfig({
  site,
  base,
  output: 'static',
  outDir,
  ...(netlify ? {
    srcDir: './deploy/netlify',
    publicDir: './deploy/netlify/public',
    redirects: { '/': { destination: '/project-inquiry/', status: 302 } },
    build: { inlineStylesheets: 'never' },
  } : {}),
  integrations: [{
    name: 'portfolio-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        if (localInquiry) injectRoute({
          pattern: '/project-inquiry',
          entrypoint: new URL('./src/views/project-inquiry.astro', import.meta.url),
          prerender: true,
        });
        if (netlify) injectRoute({
          pattern: '/privacy',
          entrypoint: new URL('./src/pages/privacy.astro', import.meta.url),
          prerender: true,
        });
      },
      'astro:build:done': async ({ dir }) => {
        if (!netlify) return;
        await mkdir(new URL('fonts/', dir), { recursive: true });
        await Promise.all(['analytics.js', 'favicon.ico', 'fonts/inter-OFL.txt', 'fonts/manrope-OFL.txt'].map((file) =>
          copyFile(new URL(`./public/${file}`, import.meta.url), new URL(file, dir))));
      },
    },
  }],
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
