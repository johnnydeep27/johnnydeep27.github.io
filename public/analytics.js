(() => {
  const measurementId = 'G-P1312E2Z3W';
  const disableKey = `ga-disable-${measurementId}`;
  const preferenceKey = 'portfolio-analytics-v1';
  const preferenceDays = 180;
  const privacy = document.querySelector('[data-analytics-privacy]');
  const card = privacy.querySelector('[data-analytics-card]');
  const dialog = privacy.querySelector('[data-analytics-dialog]');
  const dialogTitle = dialog.querySelector('h2');
  const indicator = privacy.querySelector('[data-analytics-indicator]');
  const status = privacy.querySelector('[data-analytics-status]');
  const deny = dialog.querySelector('[data-analytics-choice="deny"]');
  const pageContext = {
    page_location: new URL(privacy.dataset.analyticsPage, location.origin).href,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
  };
  const eventNames = new Set([
    'resume_download', 'project_click', 'github_click', 'contact_click', 'email_click', 'linkedin_click',
  ]);
  let preference;
  let tagStarted = false;
  let dialogOpener;
  let lastPageFocus;

  function restoreFocus(target) {
    const fallback = lastPageFocus?.isConnected ? lastPageFocus : document.querySelector('main');
    (target?.isConnected && !target.closest('[hidden], [inert]') ? target : fallback)?.focus({ preventScroll: true });
  }

  function readPreference() {
    try {
      const saved = JSON.parse(localStorage.getItem(preferenceKey));
      if (saved?.expires > Date.now() && ['allow', 'deny'].includes(saved.choice)) return saved;
    } catch {
      // Analytics stays off when the browser cannot read a saved choice.
    }
  }

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function enableAnalytics() {
    if (tagStarted) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtag('consent', 'update', { analytics_storage: 'granted' });
    // Give the Google tag its page-view defaults before it initializes.
    gtag('set', { ...pageContext, send_page_view: false });
    gtag('js', new Date());
    gtag('config', measurementId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_expires: preferenceDays * 86400,
      cookie_update: false,
      ...pageContext,
    });
    gtag('event', 'page_view', { send_to: measurementId, ...pageContext });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    tagStarted = true;
    document.head.append(script);
  }

  function applyPreference() {
    const allowed = preference?.choice === 'allow' && preference.expires > Date.now();
    window[disableKey] = !allowed;
    if (allowed) {
      enableAnalytics();
    } else {
      for (const name of ['_ga', `_ga_${measurementId.slice(2)}`]) {
        const expired = `${name}=; Max-Age=0; Path=/`;
        document.cookie = expired;
        document.cookie = `${expired}; Domain=${location.hostname}`;
      }
    }
    const focusWasInCard = card.contains(document.activeElement);
    card.inert = Boolean(preference);
    card.hidden = Boolean(preference);
    deny.textContent = allowed ? 'Turn analytics off' : 'Decline';
    indicator.textContent = allowed ? 'Analytics is on.' : 'Analytics is off.';
    status.textContent = indicator.textContent;
    if (focusWasInCard && card.hidden) restoreFocus();
  }

  function savePreference(choice) {
    preference = { choice, expires: Date.now() + preferenceDays * 86400000 };
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(preference));
    } catch {
      // Keep the choice for this page when persistent storage is unavailable.
      if (choice === 'deny') {
        try { localStorage.removeItem(preferenceKey); } catch { /* Storage is unavailable. */ }
      }
    }
    applyPreference();
  }

  function analyticsAllowed() {
    if (preference?.choice !== 'allow') return false;
    if (preference.expires <= Date.now()) {
      preference = undefined;
      applyPreference();
      return false;
    }
    return true;
  }

  function trackLink(event) {
    if (event.defaultPrevented || !analyticsAllowed()) return;
    const link = event.target instanceof Element && event.target.closest('a[data-analytics-event]');
    if (!link || !eventNames.has(link.dataset.analyticsEvent)) return;
    const projectId = link.dataset.analyticsProject;
    const parameters = { send_to: measurementId, ...pageContext };
    if (link.dataset.analyticsEvent === 'project_click' && /^[a-z0-9-]+$/.test(projectId || '')) {
      parameters.project_id = projectId;
    }
    gtag('event', link.dataset.analyticsEvent, parameters);
  }

  preference = readPreference();
  applyPreference();
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--consent-clearance', `${card.offsetHeight}px`);
  }).observe(card);
  document.addEventListener('focusin', (event) => {
    if (!(event.target instanceof HTMLElement) || privacy.contains(event.target)) return;
    lastPageFocus = event.target;
    if (card.hidden || event.target.id === 'main') return;
    const target = event.target.getBoundingClientRect();
    const overlay = card.getBoundingClientRect();
    if (target.bottom > overlay.top && target.top < overlay.bottom &&
        target.right > overlay.left && target.left < overlay.right) {
      event.target.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
  });
  for (const opener of document.querySelectorAll('[data-analytics-settings]')) {
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialogOpener = opener;
      dialog.showModal();
      dialogTitle.focus();
    });
  }
  dialog.addEventListener('close', () => {
    restoreFocus(dialogOpener);
    dialogOpener = undefined;
  });
  for (const button of privacy.querySelectorAll('[data-analytics-choice]')) {
    button.addEventListener('click', () => {
      savePreference(button.dataset.analyticsChoice);
      if (dialog.open) dialog.close();
    });
  }
  window.addEventListener('storage', (event) => {
    if (event.key === preferenceKey || event.key === null) {
      preference = readPreference();
      applyPreference();
    }
  });
  document.addEventListener('click', trackLink);
  document.addEventListener('auxclick', (event) => {
    if (event.button === 1) trackLink(event);
  });
  if (document.querySelector('[data-inquiry-app]')) {
    for (const name of ['project_inquiry_start', 'project_inquiry_submit_success']) {
      document.addEventListener(name, () => {
        if (analyticsAllowed()) gtag('event', name, { send_to: measurementId, ...pageContext });
      });
    }
  }
})();
