import { profile } from '../data/profile';
import { sitePath } from './site-path';

export function siteUrl(site: URL, path = '') {
  return new URL(sitePath(path), site).href;
}

export function homeStructuredData(site: URL) {
  const url = siteUrl(site);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${url}#person`,
        name: profile.name,
        jobTitle: profile.title,
        url,
        sameAs: [profile.linkedin, profile.github],
      },
      {
        '@type': 'WebSite',
        '@id': `${url}#website`,
        url,
        name: `${profile.name} Portfolio`,
        inLanguage: 'en',
        author: { '@id': `${url}#person` },
      },
    ],
  };
}
