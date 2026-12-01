export {};

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

interface Captcha {
  render(container: HTMLElement, options: {
    sitekey: string;
    size: 'compact';
    callback: () => void;
    'expired-callback': () => void;
    'chalexpired-callback': () => void;
    'error-callback': () => void;
  }): string;
  getResponse(widget: string): string;
  reset(widget: string): void;
}

declare global {
  interface Window {
    hcaptcha?: Captcha;
    portfolioInquiryCaptchaReady?: () => void;
  }
}

const endpoint = 'https://api.web3forms.com/submit';
// Web3Forms documents this access key as a public form identifier.
const accessKey = '17266b4b-731d-4f57-91be-73af40d0d7ad';
const captchaSiteKey = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';

function isWebLink(value: string) {
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && ['http:', 'https:'].includes(url.protocol) &&
      !url.username && !url.password && !/\s/.test(value);
  } catch {
    return false;
  }
}

function controls(field: HTMLElement) {
  return Array.from(field.querySelectorAll<Control>('input, select, textarea'));
}

function values(field: HTMLElement) {
  return controls(field)
    .filter((control) => !(control instanceof HTMLInputElement) ||
      !['radio', 'checkbox'].includes(control.type) || control.checked)
    .map((control) => control.id === 'privacy' ? 'Acknowledged' : control.value.trim())
    .filter(Boolean);
}

function validationMessage(field: HTMLElement) {
  const [control] = controls(field);
  const [value = ''] = values(field);
  const kind = field.dataset.kind;
  if (control.required && !value) {
    if (kind === 'radio' || kind === 'select') return 'Choose an option to continue.';
    if (kind === 'acknowledgment') return 'Acknowledge the privacy notice to continue.';
    return 'Enter an answer to continue.';
  }
  if (kind === 'date' && (control.validity.badInput || control.validity.rangeOverflow)) return 'Enter a valid date with a four-digit year.';
  const limit = control instanceof HTMLSelectElement ? -1 : control.maxLength;
  if (limit >= 0 && control.value.length > limit) return `Use ${limit} characters or fewer.`;
  if (!value) return '';
  if (kind === 'email' && control.validity.typeMismatch) return 'Enter an email address such as name@example.com.';
  if (kind === 'url' && !isWebLink(value)) return 'Enter a complete http:// or https:// link without credentials.';
  if (kind === 'link-list' && !value.split('\n').map((line) => line.trim()).filter(Boolean).every(isWebLink)) {
    return 'Enter one complete http:// or https:// link per line, without credentials.';
  }
  if (kind === 'phone' && (!/^\+?[\d ().-]+$/.test(value) || !/^\d{5,15}$/.test(value.replace(/\D/g, '')))) {
    return 'Enter a phone number with 5 to 15 digits, including the country code if needed.';
  }
  return '';
}

function renderValidation(field: HTMLElement, message: string) {
  const error = field.querySelector<HTMLElement>('.inquiry-error')!;
  error.textContent = message;
  error.hidden = !message;
  for (const control of controls(field)) {
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  }
}

const app = document.querySelector<HTMLElement>('[data-inquiry-app]');
if (app) initialize(app);

function initialize(app: HTMLElement) {
  const form = app.querySelector<HTMLFormElement>('form')!;
  const panels = Array.from(form.querySelectorAll<HTMLElement>('[data-inquiry-panel]'));
  const panelHeadings = panels.map((panel) => panel.querySelector<HTMLElement>('h2')!);
  const fieldsByPanel = panels.map((panel) => Array.from(panel.querySelectorAll<HTMLElement>('[data-field]')));
  const fields = new Map(fieldsByPanel.flat().map((field) => [field.dataset.field!, field]));
  const indicators = app.querySelectorAll('.inquiry-steps li');
  const progressRegion = app.querySelector<HTMLElement>('[data-inquiry-progress]')!;
  const progress = app.querySelector<HTMLProgressElement>('progress')!;
  const progressLabel = app.querySelector('#inquiry-progress-label')!;
  const currentStepLabel = app.querySelector('[data-inquiry-current]')!;
  const nextStepLabel = app.querySelector('[data-inquiry-next-label]')!;
  const segments = app.querySelectorAll('.inquiry-segments span');
  const review = app.querySelector<HTMLElement>('[data-inquiry-review]')!;
  const reviewIndex = panels.length - 1;
  const send = form.querySelector<HTMLButtonElement>('[data-inquiry-send]')!;
  const loadCaptcha = form.querySelector<HTMLButtonElement>('[data-inquiry-load-captcha]')!;
  const verificationTitle = form.querySelector<HTMLElement>('[data-inquiry-verification-title]')!;
  const verificationHelp = form.querySelector<HTMLElement>('[data-inquiry-verification-help]')!;
  const captchaContainer = form.querySelector<HTMLElement>('[data-inquiry-captcha]')!;
  const status = form.querySelector<HTMLElement>('[data-inquiry-status]')!;
  const error = form.querySelector<HTMLElement>('[data-inquiry-error]')!;
  let step = 0;
  let editing = false;
  let started = false;
  let sending = false;
  let sent = false;
  let captchaWidget: string | undefined;

  function syncConditions() {
    for (const field of fields.values()) {
      if (!field.dataset.when) continue;
      const rules: Record<string, string[]> = JSON.parse(field.dataset.when);
      const relevant = Object.entries(rules).some(([id, expected]) => {
        const answers = values(fields.get(id)!);
        return expected.some((answer) => answer === 'present' ? answers.length > 0 : answers.includes(answer));
      });
      field.hidden = !relevant;
      for (const control of controls(field)) control.disabled = !relevant;
      if (!relevant) renderValidation(field, '');
    }
  }

  function validate(index: number) {
    let firstInvalid: Control | undefined;
    for (const field of fieldsByPanel[index]) {
      if (field.hidden) continue;
      const message = validationMessage(field);
      renderValidation(field, message);
      if (message) {
        const disclosure = field.closest<HTMLDetailsElement>('[data-inquiry-optional]');
        if (disclosure) disclosure.open = true;
        firstInvalid ??= controls(field)[0];
      }
    }
    return firstInvalid;
  }

  function entries(index: number) {
    return fieldsByPanel[index]
      .filter((field) => !field.hidden)
      .map((field) => ({ id: field.dataset.field!, label: field.dataset.label!, answer: values(field).join(', ') }))
      .filter(({ answer }) => answer);
  }

  function renderReview() {
    review.replaceChildren();
    for (let index = 0; index < reviewIndex; index++) {
      const title = panelHeadings[index].textContent!;
      const section = document.createElement('section');
      const header = document.createElement('div');
      header.className = 'inquiry-review-heading';
      const heading = document.createElement('h3');
      heading.textContent = title;
      const edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'button button-secondary';
      edit.textContent = 'Edit';
      edit.setAttribute('aria-label', `Edit ${title.toLowerCase()}`);
      edit.addEventListener('click', () => {
        if (sending) return;
        editing = true;
        const disclosure = panels[index].querySelector<HTMLDetailsElement>('[data-inquiry-optional]');
        if (disclosure && fieldsByPanel[index].some((field) => disclosure.contains(field) && values(field).length > 0)) {
          disclosure.open = true;
        }
        show(index);
      });
      header.append(heading, edit);
      section.append(header);
      const answers = entries(index);
      if (answers.length) {
        const list = document.createElement('dl');
        for (const { label, answer } of answers) {
          const term = document.createElement('dt');
          const detail = document.createElement('dd');
          term.textContent = label;
          detail.textContent = answer;
          list.append(term, detail);
        }
        section.append(list);
      } else {
        const empty = document.createElement('p');
        empty.textContent = 'No answers provided.';
        section.append(empty);
      }
      review.append(section);
    }
  }

  function announce(message: string, problem = '') {
    status.textContent = message;
    error.textContent = problem;
  }

  function focusHeading(heading: HTMLElement) {
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  }

  function show(index: number) {
    if (step === reviewIndex && index !== reviewIndex && captchaWidget !== undefined) {
      window.hcaptcha?.reset(captchaWidget);
      announce('');
    }
    step = index;
    panels.forEach((panel, position) => {
      panel.hidden = position !== step;
      const current = indicators[position];
      current.classList.toggle('is-complete', position < step);
      segments[position].classList.toggle('is-complete', position < step);
      segments[position].classList.toggle('is-current', position === step);
      if (position === step) current.setAttribute('aria-current', 'step');
      else current.removeAttribute('aria-current');
      const next = panel.querySelector('[data-inquiry-next]');
      if (next) next.textContent = editing ? 'Return to review' : position === reviewIndex - 1 ? 'Review answers' : 'Continue';
    });
    progress.value = step + 1;
    progressLabel.textContent = `Step ${step + 1} of ${panels.length}`;
    currentStepLabel.textContent = panelHeadings[step].textContent;
    const nextHeading = panelHeadings[editing ? reviewIndex : step + 1];
    nextStepLabel.textContent = nextHeading ? `Next: ${nextHeading.textContent}` : '';
    if (step === reviewIndex) renderReview();
    panelHeadings[step].focus({ preventScroll: true });
    progressRegion.scrollIntoView({ block: 'start' });
  }

  function goToReview() {
    syncConditions();
    for (let index = 0; index < reviewIndex; index++) {
      const invalid = validate(index);
      if (invalid) {
        if (step !== index) show(index);
        invalid.focus();
        return false;
      }
    }
    editing = false;
    if (step !== reviewIndex) show(reviewIndex);
    return true;
  }

  function onAnswer(event: Event) {
    if (!(event.target instanceof Element)) return;
    const field = event.target.closest<HTMLElement>('[data-field]');
    if (!field) return;
    if (!started) {
      started = true;
      document.dispatchEvent(new Event('project_inquiry_start'));
    }
    syncConditions();
    if (field.querySelector('[aria-invalid="true"]')) renderValidation(field, validationMessage(field));
  }

  loadCaptcha.addEventListener('click', () => {
    if (loadCaptcha.hasAttribute('aria-disabled') || captchaWidget !== undefined) return;
    loadCaptcha.setAttribute('aria-disabled', 'true');
    announce('Loading verification…');
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://js.hcaptcha.com/1/api.js?onload=portfolioInquiryCaptchaReady&render=explicit&recaptchacompat=off';
    const timeout = window.setTimeout(loadFailure, 15_000);

    function loadFailure() {
      window.clearTimeout(timeout);
      delete window.portfolioInquiryCaptchaReady;
      script.remove();
      loadCaptcha.removeAttribute('aria-disabled');
      announce('', 'Verification could not load. Start verification again or use the email link.');
    }

    window.portfolioInquiryCaptchaReady = () => {
      window.clearTimeout(timeout);
      delete window.portfolioInquiryCaptchaReady;
      try {
        if (!window.hcaptcha) throw new Error('Verification unavailable');
        captchaWidget = window.hcaptcha.render(captchaContainer, {
          sitekey: captchaSiteKey,
          size: 'compact',
          callback: () => { if (!sending) announce('Verification complete. You can now send your inquiry.'); },
          'expired-callback': () => { if (!sending) announce('', 'Verification expired. Complete it again before sending.'); },
          'chalexpired-callback': () => { if (!sending) announce('', 'The challenge timed out. Start it again.'); },
          'error-callback': () => { if (!sending) announce('', 'Verification encountered a problem. Try the challenge again or use the email link.'); },
        });
        const moveFocus = document.activeElement === loadCaptcha || document.activeElement === document.body;
        loadCaptcha.hidden = true;
        verificationHelp.textContent = 'Complete the hCaptcha challenge.';
        announce('');
        if (step === reviewIndex && moveFocus) focusHeading(verificationTitle);
      } catch {
        loadFailure();
      }
    };
    script.addEventListener('error', loadFailure, { once: true });
    document.head.append(script);
  });

  send.addEventListener('click', async () => {
    if (sending || sent || step !== reviewIndex || !goToReview()) return;
    const widget = captchaWidget;
    const captcha = window.hcaptcha;
    const token = widget !== undefined && captcha ? captcha.getResponse(widget) : '';
    if (!token || widget === undefined || !captcha) {
      announce('', 'Complete hCaptcha verification before sending.');
      if (!loadCaptcha.hidden && !loadCaptcha.hasAttribute('aria-disabled')) loadCaptcha.focus();
      else if (widget !== undefined) focusHeading(verificationTitle);
      return;
    }

    sending = true;
    // Keep the focused button in the tab order while the request is pending.
    send.setAttribute('aria-disabled', 'true');
    review.querySelectorAll<HTMLButtonElement>('button').forEach((button) => { button.disabled = true; });
    panels[reviewIndex].querySelector<HTMLButtonElement>('[data-inquiry-back]')!.disabled = true;
    announce('Sending your inquiry…');
    const answers = Object.fromEntries(fieldsByPanel.flatMap((_, index) => entries(index))
      .map(({ id, label, answer }) => [id === 'email' || id === 'name' ? id : label, answer]));

    let failure = 'Delivery could not be confirmed. Check with John before sending again to avoid a duplicate. Your answers are still here.';
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        body: JSON.stringify({
          access_key: accessKey,
          subject: 'Portfolio project inquiry',
          from_name: 'John Curbi Portfolio',
          ...answers,
          'h-captcha-response': token,
        }),
      });
      const result: { success?: unknown; message?: unknown; body?: { message?: unknown } } | null = await response.json();
      const providerMessage = result?.message ?? result?.body?.message;
      if (response.ok && result?.success === true) {
        sent = true;
      } else if (typeof providerMessage === 'string' && /captcha/i.test(providerMessage)) {
        failure = 'Verification was rejected or expired. Complete hCaptcha again and select Send inquiry.';
      } else if (response.status >= 400 && response.status < 500) {
        failure = 'Web3Forms did not accept the inquiry. Your answers are still here. You can verify again and retry, or email John.';
      }
    } catch {
      // The request may have reached the provider before the connection failed.
    } finally {
      window.clearTimeout(timeout);
      sending = false;
      captcha.reset(widget);
    }

    if (sent) {
      form.reset();
      syncConditions();
      review.replaceChildren();
      announce('');
      form.hidden = true;
      progressRegion.hidden = true;
      const success = app.querySelector<HTMLElement>('[data-inquiry-success]')!;
      success.hidden = false;
      focusHeading(success.querySelector('h2')!);
      document.dispatchEvent(new Event('project_inquiry_submit_success'));
    } else {
      announce('', failure);
      send.removeAttribute('aria-disabled');
      review.querySelectorAll<HTMLButtonElement>('button').forEach((button) => { button.disabled = false; });
      panels[reviewIndex].querySelector<HTMLButtonElement>('[data-inquiry-back]')!.disabled = false;
    }
  });

  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('input', onAnswer);
  form.addEventListener('change', onAnswer);
  form.querySelectorAll('[data-inquiry-next]').forEach((button) => button.addEventListener('click', () => {
    const invalid = validate(step);
    if (invalid) invalid.focus();
    else if (editing || step === reviewIndex - 1) goToReview();
    else show(step + 1);
  }));
  form.querySelectorAll('[data-inquiry-back]').forEach((button) => button.addEventListener('click', () => {
    if (!sending) show(step - 1);
  }));

  syncConditions();
  app.hidden = false;
  document.querySelector<HTMLElement>('[data-inquiry-fallback]')!.hidden = true;
}
