import { getReleaseConfig, portfolioOrigin } from '../../release.config.mjs';

export function sitePath(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path}`;
}

export function portfolioPath(path = '') {
  return getReleaseConfig().target === 'netlify' ? new URL(path, portfolioOrigin).href : sitePath(path);
}
