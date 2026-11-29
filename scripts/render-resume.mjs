import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { setTimeout } from 'node:timers/promises';
import { chromium } from 'playwright';
import { getReleaseConfig } from '../release.config.mjs';

const { mode, localReview, base } = getReleaseConfig();
if (mode !== 'preview' || localReview || base !== '/') {
  throw new Error('Build the public-safe root preview before generating the résumé.');
}

const origin = 'http://127.0.0.1:4323';
const review = '.review/phase-4c';
const server = spawn(process.execPath, [
  'node_modules/astro/bin/astro.mjs', 'preview', '--host', '127.0.0.1', '--port', '4323', '--strictPort',
], { stdio: 'inherit' });
let browser;
try {
  const url = `${origin}/resume/`;
  for (let attempt = 0; attempt < 40; attempt++) {
    if (server.exitCode !== null) throw new Error('The résumé preview server exited.');
    if (await fetch(url).then((response) => response.ok, () => false)) break;
    if (attempt === 39) throw new Error('The built résumé did not become available.');
    await setTimeout(250);
  }

  await mkdir(review, { recursive: true });
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(url);
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ format: 'A4', path: 'public/john-curbi-resume.pdf', tagged: true, outline: true });
  await page.pdf({ format: 'Letter', path: `${review}/resume-Letter.pdf`, tagged: true, outline: true });
} finally {
  await browser?.close();
  if (server.exitCode === null) server.kill();
}
