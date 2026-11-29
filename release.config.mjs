export function getReleaseConfig(env = process.env) {
  const mode = env.RELEASE_MODE ?? 'preview';
  if (mode !== 'preview' && mode !== 'production') {
    throw new Error('RELEASE_MODE must be preview or production.');
  }

  const localReview = env.PORTFOLIO_LOCAL_REVIEW === '1' || Boolean(env.PORTFOLIO_LOCAL_REVIEW_METRICS);
  if (localReview && (mode !== 'preview' || env.CI || env.SITE_URL)) {
    throw new Error('Pending metrics require preview mode without SITE_URL or CI.');
  }

  const base = env.SITE_BASE ?? '/';
  if (!/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(base)) {
    throw new Error('SITE_BASE must be a root-relative path such as /portfolio.');
  }

  let site;
  if (env.SITE_URL) {
    try {
      const url = new URL(env.SITE_URL);
      if (url.protocol === 'https:' && !url.username && !url.password &&
          url.pathname === '/' && !url.search && !url.hash) {
        site = url.origin;
      }
    } catch {
      // Report the same configuration error for malformed and unsupported URLs.
    }
    if (!site) throw new Error('SITE_URL must be an HTTPS origin without a path, credentials or query.');
  }
  const released = mode === 'production' && env.GITHUB_ACTIONS === 'true'
    && env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.PORTFOLIO_RELEASE_AUTHORIZED === 'true';
  if (mode === 'production' && (site !== 'https://johnnydeep27.github.io' || base !== '/'
    || (env.CI && !released))) {
    throw new Error('Production requires the approved portfolio origin and root base. CI requires an authorized manual release.');
  }
  if (released && !['true', 'false'].includes(env.PORTFOLIO_ENABLE_INDEXING)) {
    throw new Error('An authorized release must explicitly select its indexing setting.');
  }

  const indexable = mode === 'production' && (!released || env.PORTFOLIO_ENABLE_INDEXING === 'true');
  const outDir = mode === 'production' && !released ? './.review/production-dist'
    : localReview ? './.review/local-preview-dist' : './dist';
  return { mode, site, outDir, localReview, indexable, released, base: base === '/' ? '/' : base.replace(/\/$/, '') };
}
