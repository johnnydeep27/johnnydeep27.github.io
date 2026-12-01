import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { getReleaseConfig, portfolioOrigin } from '../release.config.mjs';

const endpoint = 'https://api.web3forms.com/submit';
const business = 'Example Studio (synthetic)';
const email = 'example-studio@example.com';
const injection = '<img src=x onerror=alert(1)>';
const { mode, target, localInquiry } = getReleaseConfig();
const production = mode === 'production';
const netlify = target === 'netlify';
const netlifyCsp = netlify ? readFileSync('netlify.toml', 'utf8').match(/^\s*Content-Security-Policy = "([^"]+)"$/m)?.[1] : undefined;
test.skip(!localInquiry, 'The GitHub Pages artifact excludes the inquiry form.');
const captchaScript = `
  let token = '';
  window.hcaptcha = {
    render(container, options) {
      const solve = document.createElement('button');
      solve.type = 'button';
      solve.textContent = 'Complete test verification';
      solve.onclick = () => { token = 'mock-captcha-token'; options.callback(token); };
      const expire = document.createElement('button');
      expire.type = 'button';
      expire.textContent = 'Expire test verification';
      expire.onclick = () => { token = ''; options['expired-callback'](); };
      container.append(solve, expire);
      return 'mock-widget';
    },
    getResponse() { return token; },
    reset() { token = ''; }
  };
  window.portfolioInquiryCaptchaReady();
`;

test.beforeEach(async ({ page, baseURL }) => {
  // All external requests in these tests are either fulfilled by a fixture or blocked.
  const origin = new URL(baseURL!).origin;
  await page.route('**/*', async (route) => {
    if (!route.request().url().startsWith(`${origin}/`)) return route.abort();
    if (netlify && route.request().resourceType() === 'document') {
      if (!netlifyCsp) throw new Error('Netlify Content-Security-Policy is missing.');
      const response = await route.fetch({ maxRedirects: 0 });
      return route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': netlifyCsp } });
    }
    return route.continue();
  });
});

function panel(page: Page) {
  return page.locator('[data-inquiry-panel]:visible');
}

function next(page: Page) {
  return panel(page).locator('[data-inquiry-next]');
}

function businessDisclosure(page: Page) {
  return page.locator('[data-inquiry-optional] summary');
}

async function fillRequiredBusiness(page: Page) {
  await page.locator('#business').fill(business);
  await page.locator('#industry').selectOption('Retail');
  await page.locator('#service-areas').fill('Online only');
  await page.locator('#offers').fill('Example products');
}

async function completeBusiness(page: Page) {
  await fillRequiredBusiness(page);
  await businessDisclosure(page).click();
  await page.locator('#description').fill(injection);
  await businessDisclosure(page).click();
  await next(page).click();
}

async function completeInquiry(page: Page, type = 'New website') {
  await completeBusiness(page);
  await panel(page).getByRole('radio', { name: type, exact: true }).check();
  await page.locator('#objectives').fill('Improve qualified inquiries');
  await page.locator('#audience').fill('Local retailers');
  await page.locator('#visitor-action').fill('Request an estimate');
  await next(page).click();
  if (type === 'E-commerce') await page.locator('#store-details').fill('Irrelevant detail after edit');
  await next(page).click();
  await next(page).click();
  await panel(page).getByRole('radio', { name: 'PHP', exact: true }).check();
  await next(page).click();
  await page.locator('#name').fill('Example Contact');
  await page.locator('#email').fill(email);
  await panel(page).getByRole('radio', { name: 'Email', exact: true }).check();
  await page.locator('#privacy').check();
  await next(page).click();
  await expect(panel(page).getByRole('heading', { name: 'Review your inquiry' })).toBeFocused();
}

test('contact entry, keyboard validation, and conditional formats', async ({ page }) => {
  if (netlify) {
    await page.goto('./project-inquiry/');
    await expect(page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Contact' }))
      .toHaveAttribute('href', `${portfolioOrigin}/contact/`);
    await page.getByRole('region', { name: 'Optional analytics' }).getByRole('button', { name: 'Decline', exact: true }).click();
  } else {
    await page.goto('./contact/');
    await page.getByRole('link', { name: 'Start a project inquiry' }).click();
  }
  await expect(page).toHaveURL(/\/project-inquiry\/$/);
  await next(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#business')).toBeFocused();
  await expect(page.locator('#business')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#business').press('Enter');
  await expect(page).toHaveURL(/\/project-inquiry\/$/);
  await expect(panel(page).getByLabel('Business or brand name', { exact: false })).toHaveAttribute('placeholder', /North Shore/);
  await fillRequiredBusiness(page);
  const industry = page.locator('#industry');
  const customIndustry = page.locator('#other-industry');
  await industry.selectOption('Other');
  await next(page).click();
  await expect(customIndustry).toBeFocused();
  await expect(customIndustry).toHaveAttribute('aria-invalid', 'true');
  await customIndustry.fill('Urban agriculture');
  await industry.selectOption('Retail');
  await expect(customIndustry).toBeHidden();
  await industry.selectOption('Other');
  await expect(customIndustry).toHaveValue('Urban agriculture');
  await expect(page.locator('#website')).toBeHidden();
  await businessDisclosure(page).press('Enter');
  await page.locator('#website').fill('ftp://example.com/');
  await businessDisclosure(page).press('Enter');
  await expect(page.locator('#website')).toBeHidden();
  await next(page).click();
  await expect(page.locator('#website')).toBeFocused();
  await page.locator('#website').fill('https://example.com/');
  await page.locator('#social').fill('https://example.com/\njavascript:alert(1)');
  await next(page).click();
  await expect(page.locator('#social')).toHaveAttribute('aria-invalid', 'true');
  await page.locator('#social').fill('https://example.com/');
  await businessDisclosure(page).click();
  await next(page).click();
  await expect(panel(page).getByRole('heading')).toBeFocused();
  await expect(page.locator('#website-problems')).toBeVisible();
  await page.locator('#project-type-0').focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowRight');
  await expect(panel(page).getByRole('radio', { name: 'Redesign', exact: true })).toBeChecked();
  await panel(page).getByRole('radio', { name: 'Other', exact: true }).check();
  await next(page).click();
  await expect(page.locator('#other-project')).toBeFocused();
  await panel(page).getByRole('button', { name: 'Back' }).click();
  await expect(page.locator('#business')).toHaveValue(business);
  await businessDisclosure(page).click();
  await expect(page.locator('#website')).toHaveValue('https://example.com/');
});

test('Netlify consent is independent from the portfolio origin', async ({ page }) => {
  test.skip(!netlify, 'This check applies to the Netlify artifact.');
  await page.route(`${portfolioOrigin}/`, (route) => route.fulfill({ contentType: 'text/html', body: '<title>Portfolio origin</title>' }));
  await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.goto(portfolioOrigin);
  await page.evaluate(() => localStorage.setItem('portfolio-analytics-v1', JSON.stringify({
    choice: 'deny', expires: Date.now() + 60_000,
  })));
  await page.goto('./project-inquiry/');
  const card = page.getByRole('region', { name: 'Optional analytics' });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Accept analytics', exact: true }).click();
  await expect(card).toBeHidden();
  await page.goto(portfolioOrigin);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('portfolio-analytics-v1')!).choice)).toBe('deny');
});

test('disabled JavaScript provides an email fallback without a submittable form', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('./project-inquiry/');
    await expect(page.getByRole('link', { name: 'email John Curbi' })).toHaveAttribute('href', /^mailto:/);
    await expect(page.getByRole('button', { name: 'Continue' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Send inquiry' })).toHaveCount(0);
  } finally {
    await context.close();
  }
});

for (const allowAnalytics of [false, true]) {
  test(`review editing and confirmed delivery with analytics ${allowAnalytics ? 'allowed' : 'declined'}`, async ({ page }) => {
    let captchaLoads = 0;
    await page.route('https://js.hcaptcha.com/**', (route) => {
      captchaLoads++;
      return route.fulfill({ contentType: 'application/javascript', body: captchaScript });
    });
    let calls = 0;
    let payload: Record<string, string> | undefined;
    let finish!: () => void;
    const wait = new Promise<void>((resolve) => { finish = resolve; });
    await page.route(endpoint, async (route) => {
      calls++;
      payload = route.request().postDataJSON();
      await wait;
      await route.fulfill({ json: { success: true } });
    });
    const consoleMessages: string[] = [];
    page.on('console', (message) => consoleMessages.push(message.text()));
    await page.route('https://www.googletagmanager.com/**', (route) => route.fulfill({ body: '', contentType: 'application/javascript' }));
    await page.goto('./project-inquiry/');
    if (production) {
      const card = page.getByRole('region', { name: 'Optional analytics' });
      await card.getByRole('button', { name: allowAnalytics ? 'Accept analytics' : 'Decline', exact: true }).click();
    }
    await completeInquiry(page, 'E-commerce');
    expect(captchaLoads).toBe(0);
    await expect(panel(page)).toContainText('Irrelevant detail after edit');
    await expect(panel(page)).toContainText(injection);
    await expect(panel(page).locator('img')).toHaveCount(0);
    await panel(page).getByRole('button', { name: 'Edit your business' }).click();
    await expect(page.locator('#description')).toBeVisible();
    await expect(page.locator('#description')).toHaveValue(injection);
    await page.locator('#industry').selectOption('Other');
    await page.locator('#other-industry').fill('Urban agriculture');
    if (!allowAnalytics) await page.locator('#industry').selectOption('Retail');
    await businessDisclosure(page).click();
    await next(page).click();
    await panel(page).getByRole('button', { name: 'Edit project goals' }).click();
    await panel(page).getByRole('radio', { name: 'New website', exact: true }).check();
    await next(page).click();
    await expect(panel(page)).not.toContainText('Irrelevant detail after edit');
    const send = panel(page).getByRole('button', { name: 'Send inquiry' });
    await send.click();
    await expect(panel(page).getByRole('alert')).toContainText('Complete hCaptcha');
    expect(calls).toBe(0);
    await panel(page).getByRole('button', { name: 'Start verification' }).click();
    await panel(page).getByRole('button', { name: 'Complete test verification' }).click();
    await panel(page).getByRole('button', { name: 'Expire test verification' }).click();
    await expect(panel(page).getByRole('alert')).toContainText('Verification expired');
    await send.click();
    expect(calls).toBe(0);
    await panel(page).getByRole('button', { name: 'Complete test verification' }).click();
    try {
      await send.click();
      await expect(send).toHaveAttribute('aria-disabled', 'true');
      await expect(panel(page).getByRole('status')).toContainText('Sending your inquiry');
      await send.dispatchEvent('click');
      await expect(page.getByRole('heading', { name: 'Inquiry sent' })).toHaveCount(0);
    } finally {
      finish();
    }
    await expect(page.getByRole('heading', { name: 'Inquiry sent' })).toBeFocused();
    expect(calls).toBe(1);
    expect(payload).toMatchObject({
      subject: 'Portfolio project inquiry',
      email,
      'Business or brand name': business,
      'Business description': injection,
      Industry: allowAnalytics ? 'Other' : 'Retail',
      'h-captcha-response': 'mock-captcha-token',
    });
    if (allowAnalytics) expect(payload).toHaveProperty('Specify your industry', 'Urban agriculture');
    else expect(payload).not.toHaveProperty('Specify your industry');
    expect(payload).not.toHaveProperty('Products, payments and fulfillment');
    await expect(page.locator('#business')).toHaveValue('');
    await expect(page.locator('#email')).toHaveValue('');
    await expect(page.locator('#privacy')).not.toBeChecked();
    expect(await page.evaluate(() => window.hcaptcha?.getResponse('mock-widget'))).toBe('');
    const browserData = await page.evaluate(() => ({
      url: location.href,
      local: { ...localStorage },
      session: { ...sessionStorage },
      ga: (window as Window & { dataLayer?: unknown[] }).dataLayer ?? [],
    }));
    for (const answer of [business, email, injection]) {
      expect(JSON.stringify(browserData)).not.toContain(answer);
      expect(consoleMessages.join('\n')).not.toContain(answer);
    }
    const events = browserData.ga.map((entry) => Object.values(entry as object))
      .filter(([command, name]) => command === 'event' && String(name).startsWith('project_inquiry_'));
    expect(events.map(([, name]) => name)).toEqual(production && allowAnalytics
      ? ['project_inquiry_start', 'project_inquiry_submit_success'] : []);
    for (const [, , parameters] of events) expect(Object.keys(parameters).sort()).toEqual(['page_location', 'page_referrer', 'send_to']);
  });
}

test('failed verification loading, rejected CAPTCHA and uncertain delivery preserve answers', async ({ page }) => {
  let attempts = 0;
  await page.route(endpoint, (route) => {
    attempts++;
    if (attempts === 1) return route.fulfill({ json: { success: false, message: `Invalid CAPTCHA ${injection}` } });
    return route.abort('connectionreset');
  });
  await page.goto('./project-inquiry/');
  if (production) await page.getByRole('region', { name: 'Optional analytics' }).getByRole('button', { name: 'Decline', exact: true }).click();
  await completeInquiry(page);
  const load = panel(page).getByRole('button', { name: 'Start verification' });
  await load.click();
  await expect(panel(page).getByRole('alert')).toContainText('Verification could not load');
  await page.route('https://js.hcaptcha.com/**', (route) => route.fulfill({ contentType: 'application/javascript', body: captchaScript }));
  await load.click();
  const solve = panel(page).getByRole('button', { name: 'Complete test verification' });
  const send = panel(page).getByRole('button', { name: 'Send inquiry' });
  await solve.click();
  await send.click();
  await expect(panel(page).getByRole('alert')).toContainText('Verification was rejected or expired');
  await expect(panel(page).getByRole('alert')).not.toContainText(injection);
  await solve.click();
  await send.click();
  await expect(panel(page).getByRole('alert')).toContainText('Delivery could not be confirmed');
  await expect(panel(page)).toContainText(business);
  await expect(panel(page)).toContainText(email);
  expect(attempts).toBe(2);
  await expect(page.getByRole('heading', { name: 'Inquiry sent' })).toHaveCount(0);
});

test('review is accessible at 320 CSS pixels with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./project-inquiry/');
  if (production) await page.getByRole('region', { name: 'Optional analytics' }).getByRole('button', { name: 'Decline', exact: true }).click();
  const stepper = page.getByRole('complementary', { name: 'Questionnaire progress' });
  await expect(stepper.locator('.inquiry-steps')).toBeHidden();
  await expect(stepper.locator('[data-inquiry-current]')).toHaveText('Your business');
  await expect(stepper).toContainText('Step 1 of 7');
  await expect(stepper.locator('[data-inquiry-next-label]')).toHaveText('Next: Project goals');
  await expect(stepper.locator('.inquiry-segments span')).toHaveCount(7);
  await expect(stepper.locator('.inquiry-segments .is-complete')).toHaveCount(0);
  await expect(stepper.locator('.inquiry-segments .is-current')).toHaveCount(1);
  await completeInquiry(page);
  const visiblePanel = panel(page);
  await expect(stepper.locator('[data-inquiry-current]')).toHaveText('Review your inquiry');
  await expect(stepper).toContainText('Step 7 of 7');
  await expect(stepper.locator('[data-inquiry-next-label]')).toBeHidden();
  await expect(stepper.locator('.inquiry-segments .is-complete')).toHaveCount(6);
  const actions = visiblePanel.locator('.inquiry-actions');
  const send = actions.getByRole('button', { name: 'Send inquiry' });
  expect((await send.boundingBox())!.width).toBeCloseTo((await actions.boundingBox())!.width);
  await expect(visiblePanel).toHaveCSS('animation-name', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  const result = await new AxeBuilder({ page })
    .include('[aria-labelledby="inquiry-review-title"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(result.violations).toEqual([]);
});
