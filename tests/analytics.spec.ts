import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { getReleaseConfig } from '../release.config.mjs';

test('analytics requires consent, measures approved links and honors withdrawal', async ({ page, context }) => {
  test.skip(getReleaseConfig().mode !== 'production', 'The noindex preview has no active analytics.');
  let googleRequests = 0;
  await page.route('https://www.googletagmanager.com/gtag/js?id=G-P1312E2Z3W', async (route) => {
    googleRequests++;
    await route.fulfill({
      contentType: 'application/javascript',
      body: "document.cookie = '_ga=test; Path=/'; document.cookie = '_ga_P1312E2Z3W=test; Path=/';",
    });
  });
  const commands = () => page.evaluate(() => {
    const layer = (window as Window & { dataLayer?: IArguments[] }).dataLayer;
    return (layer ?? []).map((entry) => Array.from(entry));
  });

  await page.goto('./?private=example#selected-work');
  const card = page.getByRole('region', { name: 'Optional analytics' });
  const settings = page.getByRole('dialog', { name: 'Cookie settings' });
  const footerSettings = page.getByRole('contentinfo').getByRole('link', { name: 'Cookie settings' });
  await expect(card).toBeVisible();
  const entranceProperties = await card.evaluate((element) => getComputedStyle(element).transitionProperty.split(/,\s*/));
  expect(entranceProperties).not.toContain('opacity');
  await expect(settings).toBeHidden();
  expect(googleRequests).toBe(0);
  expect(await commands()).toEqual([]);
  await card.getByRole('button', { name: 'Decline', exact: true }).click();
  await expect(card).toBeHidden();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('portfolio-analytics-v1')!));
  expect(saved.choice).toBe('deny');
  expect(Math.abs(saved.expires - Date.now() - 180 * 86400000)).toBeLessThan(10000);
  await page.reload();
  await expect(card).toBeHidden();
  expect(googleRequests).toBe(0);

  await footerSettings.click();
  await expect(settings.getByText('Analytics is off.')).toBeVisible();
  await settings.getByRole('button', { name: 'Accept analytics' }).click();
  await expect(settings).toBeHidden();
  await expect(footerSettings).toBeFocused();
  await expect.poll(() => googleRequests).toBe(1);
  await expect.poll(async () => (await context.cookies()).some(({ name }) => name === '_ga')).toBe(true);
  const consent = await commands();
  expect(consent[0]).toEqual(['consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  }]);
  expect(consent[1]).toEqual(['consent', 'update', { analytics_storage: 'granted' }]);
  expect(consent[2]).toEqual(['set', {
    page_location: new URL('/', page.url()).href,
    page_referrer: '',
    send_page_view: false,
  }]);
  expect(consent[3][0]).toBe('js');
  expect(consent[4][2]).toEqual(expect.objectContaining({
    page_location: new URL('/', page.url()).href,
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  }));

  // Cancel default navigation after the analytics listener has seen the link.
  await page.evaluate(() => window.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) event.preventDefault();
  }));
  const eventNames = ['resume_download', 'project_click', 'github_click', 'contact_click', 'email_click', 'linkedin_click'];
  for (const eventName of eventNames) {
    await page.locator(`a[data-analytics-event="${eventName}"]`).first().click();
  }
  const events = (await commands()).filter(([command, name]) => command === 'event' && name !== 'page_view');
  expect(consent[5]).toEqual(['event', 'page_view', {
    send_to: 'G-P1312E2Z3W',
    page_location: new URL('/', page.url()).href,
    page_referrer: '',
  }]);
  expect(events.map(([, name]) => name)).toEqual(eventNames);
  for (const [, name, parameters] of events) {
    expect(parameters).toEqual({
      send_to: 'G-P1312E2Z3W',
      page_location: new URL('/', page.url()).href,
      page_referrer: '',
      ...(name === 'project_click' ? { project_id: 'gcs-farmhouse' } : {}),
    });
  }

  await footerSettings.click();
  await expect(settings.getByText('Analytics is on.')).toBeVisible();
  await settings.getByRole('button', { name: 'Turn analytics off' }).click();
  await expect(page.getByRole('status')).toHaveText('Analytics is off.');
  await expect(footerSettings).toBeFocused();
  expect(await page.evaluate(() => Reflect.get(window, 'ga-disable-G-P1312E2Z3W'))).toBe(true);
  expect((await context.cookies()).some(({ name }) => name.startsWith('_ga'))).toBe(false);
  await page.locator('a[data-analytics-event="email_click"]').first().click();
  expect((await commands()).filter(([command]) => command === 'event')).toHaveLength(7);
  await page.reload();
  expect(googleRequests).toBe(1);
  expect(await commands()).toEqual([]);
});

test('consent card and preferences fit desktop and mobile with keyboard access', async ({ page, baseURL }) => {
  test.skip(getReleaseConfig().mode !== 'production', 'The noindex preview has no active analytics.');
  const thirdPartyRequests: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== origin) thirdPartyRequests.push(request.url());
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const card = page.getByRole('region', { name: 'Optional analytics' });
  const preferences = card.getByRole('button', { name: 'Privacy preferences' });
  const dialog = page.getByRole('dialog', { name: 'Cookie settings' });
  for (const viewport of [{ width: 1440, height: 900 }, { width: 320, height: 568 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(viewport.height - box.y - box.height).toBeLessThanOrEqual(20);
    expect(box.y).toBeGreaterThanOrEqual(0);
    if (viewport.width === 1440) expect(box.x).toBeGreaterThan(viewport.width / 2);
    else expect(box.width).toBeGreaterThan(viewport.width * 0.8);
  }

  await expect(card).toHaveCSS('position', 'fixed');
  const transition = await card.evaluate((element) => parseFloat(getComputedStyle(element).transitionDuration));
  expect(transition).toBeLessThanOrEqual(0.001);
  await preferences.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Cookie settings' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Accept analytics' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(preferences).toBeFocused();
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy policy' }).click();
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(page.getByRole('heading', { name: 'What analytics measures' })).toBeVisible();
  expect(thirdPartyRequests).toEqual([]);
});

test('the open preferences dialog has no automated axe violations', async ({ page }) => {
  test.skip(getReleaseConfig().mode !== 'production', 'The noindex preview has no active analytics.');
  await page.goto('./');
  await page.getByRole('button', { name: 'Privacy preferences' }).click();
  await expect(page.getByRole('dialog', { name: 'Cookie settings' })).toBeVisible();
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});

test('withdrawal expires domain-scoped analytics cookies', async ({ page, context, baseURL }) => {
  test.skip(getReleaseConfig().mode !== 'production', 'The noindex preview has no active analytics.');
  const origin = 'https://portfolio.test';
  await page.route(`${origin}/**`, async (route) => {
    const url = new URL(route.request().url());
    const response = await page.request.get(new URL(url.pathname + url.search, baseURL).href);
    await route.fulfill({ response });
  });
  await page.route('https://www.googletagmanager.com/**', (route) => route.abort());
  await page.goto(origin);
  await page.getByRole('button', { name: 'Accept analytics' }).click();
  const names = ['_ga', '_ga_P1312E2Z3W'];
  await context.addCookies(names.map((name) => ({ name, value: 'test', domain: '.portfolio.test', path: '/' })));
  expect((await context.cookies()).filter(({ domain }) => domain === '.portfolio.test')).toHaveLength(2);
  await page.getByRole('contentinfo').getByRole('link', { name: 'Cookie settings' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Turn analytics off' }).click();
  expect((await context.cookies()).some(({ name }) => names.includes(name))).toBe(false);
});
