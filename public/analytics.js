(() => {
  const measurementId = 'G-P1312E2Z3W';
  const disableKey = `ga-disable-${measurementId}`;
  const preferenceKey = 'portfolio-analytics-v1';
  const preferenceDays = 180;
  const privacy = document.querySelector('[data-analytics-privacy]');
  const controls = privacy.querySelector('[data-analytics-controls]');
  const status = controls.querySelector('[data-analytics-status]');
  const allow = controls.querySelector('[data-analytics-choice="allow"]');
  const deny = controls.querySelector('[data-analytics-choice="deny"]');
  const pageContext = {
    page_location: new URL(privacy.dataset.analyticsPage, location.origin).href,
    page_referrer: document.referrer ? new URL(document.referrer).origin : '',
  };
  const eventNames = new Set([
    'resume_download', 'project_click', 'github_click', 'contact_click', 'email_click', 'linkedin_click',
  ]);
  let preference;
  let tagStarted = false;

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
      document.cookie = '_ga=; Max-Age=0; Path=/';
      document.cookie = `_ga_${measurementId.slice(2)}=; Max-Age=0; Path=/`;
    }
    allow.setAttribute('aria-pressed', String(allowed));
    deny.setAttribute('aria-pressed', String(preference?.choice === 'deny'));
    deny.textContent = allowed ? 'Turn analytics off' : 'Keep analytics off';
    status.textContent = allowed ? 'Analytics is on.' : 'Analytics is off.';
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

  function trackLink(event) {
    if (preference?.choice !== 'allow' || event.defaultPrevented) return;
    if (preference.expires <= Date.now()) {
      preference = undefined;
      applyPreference();
      return;
    }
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
  controls.hidden = false;
  privacy.open = !preference || location.hash === '#privacy';
  allow.addEventListener('click', () => savePreference('allow'));
  deny.addEventListener('click', () => savePreference('deny'));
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
})();
