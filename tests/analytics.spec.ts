import { expect, test } from '@playwright/test';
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
  const settings = page.locator('#privacy');
  await expect(settings.getByRole('status')).toHaveText('Analytics is off.');
  expect(googleRequests).toBe(0);
  expect(await commands()).toEqual([]);
  await settings.getByRole('button', { name: 'Keep analytics off' }).click();
  await page.reload();
  await expect(settings).not.toHaveAttribute('open', '');
  expect(googleRequests).toBe(0);

  await settings.locator('summary').click();
  await settings.getByRole('button', { name: 'Allow analytics' }).click();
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

  await settings.getByRole('button', { name: 'Turn analytics off' }).click();
  await expect(settings.getByRole('status')).toHaveText('Analytics is off.');
  expect(await page.evaluate(() => Reflect.get(window, 'ga-disable-G-P1312E2Z3W'))).toBe(true);
  expect((await context.cookies()).some(({ name }) => name.startsWith('_ga'))).toBe(false);
  await page.locator('a[data-analytics-event="email_click"]').first().click();
  expect((await commands()).filter(([command]) => command === 'event')).toHaveLength(7);
  await page.reload();
  expect(googleRequests).toBe(1);
  expect(await commands()).toEqual([]);
});
