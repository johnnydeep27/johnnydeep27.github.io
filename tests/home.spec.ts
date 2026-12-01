import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { getReleaseConfig } from '../release.config.mjs';

const { mode, site, indexable, base, localInquiry, inquiryOrigin } = getReleaseConfig();
const production = mode === 'production';
const pages = [
  { path: './', heading: 'Senior WordPress & Web Developer' },
  { path: './projects/', heading: 'Projects' },
  { path: './projects/ai-web-development-toolkit/', heading: 'AI Web Development Toolkit' },
  { path: './projects/gcs-farmhouse/', heading: 'GC’s Farmhouse' },
  { path: './404.html', heading: 'Page not found' },
  { path: './experience/', heading: 'Experience' },
  { path: './contact/', heading: 'Contact' },
  ...(localInquiry ? [{ path: './project-inquiry/', heading: 'Project inquiry' }] : []),
  { path: './resume/', heading: 'John Curbi' },
  { path: './privacy/', heading: 'Privacy policy' },
  { path: './projects/casa-elena/', heading: 'Casa Elena' },
];
const canonical = (path: string) => new URL(path, `${site}${base === '/' ? '/' : `${base}/`}`).href;

for (const { path, heading } of pages) {
  test(`${path} renders mode-appropriate metadata without third-party requests by default`, async ({ page }) => {
    const requests = new Set<string>();
    page.on('request', (request) => requests.add(new URL(request.url()).origin));
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', indexable && path !== './404.html' ? 'index, follow' : 'noindex, follow');
    if (production && path !== './404.html') {
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical(path));
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical(path));
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', canonical('./social-preview.png'));
    } else {
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
    }
    const scripts = page.locator('script:not([type="application/ld+json"])');
    const inquiry = path === './project-inquiry/';
    await expect(scripts).toHaveCount(Number(production) + Number(inquiry));
    if (production) await expect(scripts.and(page.locator('[src="/analytics.js"]'))).toHaveCount(1);
    if (inquiry) await expect(scripts.and(page.locator('[type="module"]'))).toHaveAttribute('src', /\/_astro\/project-inquiry\.astro_astro_type_script_index_0_lang\.[\w-]+\.js$/);
    if (production) {
      await expect(page.getByRole('contentinfo')).not.toContainText('Local portfolio');
    } else {
      await expect(page.getByRole('contentinfo')).toContainText('Local portfolio preview');
    }
    expect([...requests]).toEqual([new URL(page.url()).origin]);
  });

  test(`${path} has no automated axe violations`, async ({ page }) => {
    const inquiry = path === './project-inquiry/';
    if (inquiry) await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(path);
    if (inquiry) {
      const opacity = await page.locator('[data-inquiry-panel]:visible').evaluate((panel: HTMLElement) => {
        // Replay the CSS entrance while paused so axe can inspect its first frame.
        panel.style.animationName = 'none';
        getComputedStyle(panel).animationName;
        panel.style.animationPlayState = 'paused';
        panel.style.animationFillMode = 'both';
        panel.style.removeProperty('animation-name');
        const [entrance] = panel.getAnimations();
        if (!entrance?.effect) throw new Error('The inquiry panel entrance animation was not found.');
        const { activeDuration } = entrance.effect.getComputedTiming();
        if (typeof activeDuration !== 'number' || activeDuration <= 0 || !Number.isFinite(activeDuration)) {
          throw new Error('The inquiry entrance must have a finite duration.');
        }
        const samples = [0, activeDuration / 2, activeDuration].map((time) => {
          entrance.currentTime = time;
          return getComputedStyle(panel).opacity;
        });
        entrance.currentTime = 0;
        return samples;
      });
      expect(opacity).toEqual(['1', '1', '1']);
    }
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(result.violations).toEqual([]);
  });
}

test('robots and sitemap agree with the release mode and implemented routes', async ({ request }) => {
  const robots = await request.get('./robots.txt');
  expect(robots.ok()).toBe(true);
  const body = await robots.text();
  expect(body).toMatch(/^Allow: \/$/m);
  expect(body).not.toMatch(/Disallow:/i);
  expect((await request.get('./favicon.ico')).ok()).toBe(true);
  const sitemap = await request.get('./sitemap.xml');
  if (indexable) {
    expect(body).toContain(`Sitemap: ${canonical('./sitemap.xml')}`);
    expect(sitemap.ok()).toBe(true);
    const locations = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(locations.sort()).toEqual(pages.filter(({ path }) => path !== './404.html').map(({ path }) => canonical(path)).sort());
  } else {
    expect(body).not.toMatch(/Sitemap:/i);
    expect(sitemap.status()).toBe(404);
  }
  expect((await request.get('./projects/unapproved-project/')).status()).toBe(404);
  expect((await request.get('./contact/')).status()).toBe(200);
  const missing = await request.get('./missing-portfolio-page/');
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain('Page not found');
});

test('Pages contact keeps inquiry traffic off GitHub Pages', async ({ page, request }) => {
  test.skip(localInquiry, 'This check applies to the GitHub Pages artifact.');
  expect((await request.get('./project-inquiry/')).status()).toBe(404);
  await page.goto('./contact/');
  const inquiry = page.getByRole('link', { name: 'Start a project inquiry' });
  if (inquiryOrigin) await expect(inquiry).toHaveAttribute('href', new URL('/project-inquiry/', inquiryOrigin).href);
  else await expect(inquiry).toHaveCount(0);
});

test('home structured data uses the approved identity and profile', async ({ page }) => {
  await page.goto('./');
  const schema = page.locator('script[type="application/ld+json"]');
  if (!production) {
    await expect(schema).toHaveCount(0);
    return;
  }
  const data = JSON.parse((await schema.textContent())!);
  expect(data['@context']).toBe('https://schema.org');
  expect(data['@graph']).toEqual([
    expect.objectContaining({ '@type': 'Person', '@id': canonical('./#person'), name: 'John Curbi', sameAs: ['https://www.linkedin.com/in/john-curbi-244327109/', 'https://github.com/johnnydeep27'] }),
    expect.objectContaining({ '@type': 'WebSite', url: canonical('./'), author: { '@id': canonical('./#person') } }),
  ]);
  expect(data['@graph'][0]).not.toHaveProperty('email');
});

test('recruiter can review work and experience from home', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Senior WordPress & Web Developer', { exact: true })).toBeVisible();
  await expect(page.getByText('Open to full-time roles', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Explore my work' }).click();
  await expect(page).toHaveURL(/#selected-work$/);
  const work = page.getByRole('region', { name: 'Selected work' });
  await expect(work.getByRole('heading', { level: 3 })).toHaveText(['Casa Elena', 'GC’s Farmhouse', 'AI Web Development Toolkit']);
  await expect(work.getByRole('link', { name: 'Visit the live concept' })).toHaveAttribute('href', 'https://johnnydeep27.github.io/gcs-farmhouse-concept/');
  await expect(work.getByRole('img')).toHaveCount(2);
  await expect(work).toContainText('Property photography is AI-generated and illustrative.');
  await expect(work).toContainText('Delivery workflow');
  await expect(work.getByRole('link', { name: /GitHub Actions run/i })).toHaveCount(0);
  await expect(work.getByRole('table')).toHaveCount(0);
  await expect(work.getByRole('link', { name: /read case study/i })).toHaveCount(3);
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' })).toHaveAttribute('href', /\/contact\/$/);
  await expect(page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/johnnydeep27');
  const career = page.getByRole('region', { name: 'Career overview' });
  await expect(career.getByRole('heading', { level: 3 })).toHaveCount(2);
  const homeSections = page.getByRole('main').getByRole('heading', { level: 2 });
  await expect(homeSections).toHaveText(['Selected work', 'Career overview', 'Technical capabilities', 'Let’s talk about your next hire.']);
  await career.getByRole('link', { name: 'View employment history' }).click();
  await expect(page).toHaveURL(/\/experience\/$/);
  await expect(page.getByRole('heading', { name: 'First Oceanic Property Management Inc.' })).toBeVisible();
});

test('project index links the approved case, omits review summaries, and credits toolkit sources', async ({ page }) => {
  await page.goto('./projects/');
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' })).toHaveAttribute('aria-current', 'page');
  const detail = page.getByRole('link', { name: /read case study/i });
  await expect(detail).toHaveCount(3);
  const summaries = page.getByRole('region', { name: 'More projects' });
  await expect(summaries).toHaveCount(0);
  await detail.filter({ hasText: 'AI Web Development Toolkit' }).click();
  await expect(page).toHaveURL(/\/projects\/ai-web-development-toolkit\/$/);
  await expect(page.getByRole('link', { name: 'View the v1.2.0 release notes' })).toHaveAttribute('href', /releases\/tag\/v1\.2\.0$/);
  await expect(page.getByRole('link', { name: 'View the tagged source' })).toHaveAttribute('href', /tree\/v1\.2\.0$/);
  await expect(page.getByRole('link', { name: 'View the passing GitHub Actions run' })).toHaveAttribute('href', /actions\/runs\/46582974488$/);
  const onThisPage = page.getByRole('navigation', { name: 'On this page' });
  await onThisPage.getByRole('link', { name: 'Verification and limits' }).click();
  await expect(page).toHaveURL(/#verification-and-limits$/);
  await expect(page.getByRole('heading', { name: 'Verification and limits' })).toBeInViewport();
  await expect(page.getByRole('region', { name: 'Related case studies' })).toHaveCount(0);
  await page.getByRole('link', { name: 'All projects' }).click();
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
});

test('Casa Elena is marked for owner review and shows only public portfolio material', async ({ page }) => {
  await page.goto('./');
  const project = page.locator('#casa-elena');
  await expect(project).toContainText('In progress — Owner review');
  await expect(project.getByRole('link')).toHaveCount(1);
  await project.getByRole('link', { name: 'Read case study for Casa Elena' }).click();
  await expect(page).toHaveURL(/\/projects\/casa-elena\/$/);
  const article = page.getByRole('article');
  await expect(article).toContainText('In progress — Owner review');
  await expect(article).toContainText('Concept illustration');
  await expect(article.locator('img, a[href^="https:"], a[href^="http:"], a[href^="//"]')).toHaveCount(0);
  await page.getByRole('link', { name: 'Technology and verification' }).click();
  await expect(page).toHaveURL(/#technology-and-verification$/);
  await expect(page.getByRole('heading', { name: 'Technology and verification' })).toBeInViewport();
});

test('featured Farmhouse case links the live concept and shows disclosed screenshots', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Read case study for GC’s Farmhouse' }).click();
  await expect(page).toHaveURL(/\/projects\/gcs-farmhouse\/$/);
  await expect(page.getByRole('link', { name: 'Visit the live concept' })).toHaveAttribute(
    'href', 'https://johnnydeep27.github.io/gcs-farmhouse-concept/',
  );
  await expect(page.getByRole('link', { name: 'View the GitHub repository' })).toHaveAttribute(
    'href', 'https://github.com/johnnydeep27/gcs-farmhouse-concept',
  );
  const screenshots = page.getByRole('region', { name: 'Project screenshots' });
  await expect(screenshots).toContainText('AI-generated');
  const images = await screenshots.getByRole('img').all();
  expect(images).toHaveLength(2);
  await expect(images[0]).toHaveAttribute('loading', 'eager');
  await expect(images[0]).toHaveAttribute('fetchpriority', 'high');
  await expect(images[1]).toHaveAttribute('loading', 'lazy');
  for (const image of images) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
});

test('recruiter can reach approved contact, profiles and résumé from the homepage', async ({ page }) => {
  await page.goto('./');
  const recruitment = page.getByRole('region', { name: 'Let’s talk about your next hire.' });
  await expect(recruitment.getByRole('link', { name: 'Email me', exact: true })).toHaveAttribute('href', 'mailto:john.curbi27@gmail.com');
  await expect(recruitment.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/john-curbi-244327109/');
  await expect(page.getByRole('link', { name: 'Download résumé', exact: true })).toHaveAttribute('download', '');
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }).click();
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'john.curbi27@gmail.com', exact: true })).toHaveAttribute('href', 'mailto:john.curbi27@gmail.com');
  await expect(page.getByRole('link', { name: 'Connect on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/john-curbi-244327109/');
  await expect(page.getByRole('link', { name: 'View GitHub profile' })).toHaveAttribute('href', 'https://github.com/johnnydeep27');
  await page.getByRole('link', { name: 'View HTML résumé' }).click();
  await expect(page).toHaveURL(/\/resume\/$/);
});

test('public PDF is served, tagged and downloadable', async ({ page, request, browserName }) => {
  const response = await request.get('./john-curbi-resume.pdf');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toMatch(/application\/pdf/i);
  const bytes = await response.body();
  const pdf = bytes.toString('latin1');
  expect(pdf).toMatch(/^%PDF-/);
  expect(pdf).toContain('/StructTreeRoot');
  expect(pdf).toContain('/Lang (en)');
  expect([...pdf.matchAll(/\/Type \/Page\b/g)].length).toBeLessThanOrEqual(2);
  await page.goto('./contact/');
  // Use the live preview response when host download software intercepts Gecko's network request.
  if (browserName === 'firefox' && process.platform === 'win32' && process.env.PORTFOLIO_ISOLATE_PDF_DOWNLOAD === '1') {
    await page.route(response.url(), (route) => route.fulfill({ response, body: bytes }));
  }
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download résumé (PDF, A4)' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('john-curbi-resume.pdf');
  expect(await download.failure()).toBeNull();
});

test('résumé is linked, readable in print and includes the full career', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'View résumé', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Résumé' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('region', { name: 'Employment history' }).getByRole('heading', { level: 3 })).toHaveCount(5);
  await expect(page.getByText(/To print or save a PDF/)).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
  await expect(page.getByText(/To print or save a PDF/)).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Technical skills', exact: true })).toBeVisible();
});

test('narrow recruitment and résumé controls have usable targets and a visible skip link', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const route of ['./contact/', './resume/']) {
    await page.goto(route);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    const download = await page.getByRole('link', { name: 'Download résumé (PDF, A4)' }).boundingBox();
    expect(download?.height).toBeGreaterThanOrEqual(44);
    const primary = page.getByRole('navigation', { name: 'Primary' });
    for (const link of await primary.getByRole('link').all()) {
      const target = await link.boundingBox();
      expect(target?.height).toBeGreaterThanOrEqual(24);
      expect(target?.width).toBeGreaterThanOrEqual(24);
    }
  }
});

test('provides the skip link first and shows an unobscured focus ring', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await expect(skip).toHaveCSS('outline-width', '3px');
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Explore my work' })).toBeFocused();
});

test('focus follows navigation and content order in both directions', async ({ page }) => {
  await page.goto('./projects/ai-web-development-toolkit/');
  for (const name of [
    'Skip to content', 'John Curbi', 'Projects', 'Experience', 'Résumé', 'Contact', 'All projects',
    'View the v1.2.0 release notes', 'View the tagged source', 'View the passing GitHub Actions run',
  ]) {
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(name);
  }
  for (const name of ['View the tagged source', 'View the v1.2.0 release notes', 'All projects']) {
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('link', { name })).toBeFocused();
  }
});

test('respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.addStyleTag({ content: 'main { transition-duration: 1s; scroll-behavior: smooth; }' });
  await expect(page.getByRole('main')).toHaveCSS('scroll-behavior', 'auto');
  const duration = await page.getByRole('main').evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration));
  expect(duration).toBeLessThanOrEqual(0.001);
});

test('200% text collapses content grids and keeps the skip link visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./');
  await page.addStyleTag({ content: 'html {font-size: 200%}' });
  await expect(page.locator('body')).toHaveCSS('font-size', '32px');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  const measurements = await page.evaluate(() => {
    const link = document.activeElement!;
    const rect = link.getBoundingClientRect();
    const style = getComputedStyle(link);
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    const oneColumn = (selector: string) => getComputedStyle(document.querySelector(selector)!).gridTemplateColumns.split(' ').length === 1;
    return {
      fits: rect.top >= ring && rect.left >= ring && rect.bottom + ring <= innerHeight && rect.right + ring <= innerWidth,
      workStacks: oneColumn('.selected-work .project-row'),
      capabilitiesStack: oneColumn('.capability-list'),
    };
  });
  expect(measurements).toEqual({ fits: true, workStacks: true, capabilitiesStack: true });
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('320px reflow survives the WCAG text spacing overrides', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  for (const { path } of pages) {
    await page.goto(path);
    await page.addStyleTag({ content: '* {line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important} p {margin-block-end: 2em !important}' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  }
});

test('all routes remain readable at 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  for (const { path } of pages) {
    await page.goto(path);
    await page.addStyleTag({ content: 'html {font-size: 200%}' });
    await expect(page.locator('body')).toHaveCSS('font-size', '32px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(768);
  }
});

for (const width of [320, 390, 768, 1280, 1440]) {
  test.describe(`${width}px reflow`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const { path, heading } of [pages[0], pages[2]]) {
      test(`${heading} fits the viewport and keeps core actions usable`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const sizes = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
        }));
        expect(sizes.viewport).toBe(width);
        expect(sizes.content).toBeLessThanOrEqual(width);
        const action = page.getByRole('link', { name: path === './' ? 'Explore my work' : 'View the v1.2.0 release notes' });
        expect((await action.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      });
    }
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('project navigation still opens the case study', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click();
    await page.getByRole('link', { name: /read case study for AI Web Development Toolkit/i }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('AI Web Development Toolkit');
  });
});
