import type { APIRoute } from 'astro';
import { getReleaseConfig } from '../../release.config.mjs';
import { siteUrl } from '../lib/site-metadata';

export const GET: APIRoute = ({ site }) => {
  const sitemap = getReleaseConfig().indexable && site ? `Sitemap: ${siteUrl(site, 'sitemap.xml')}\n` : '';
  return new Response(`User-agent: *\nAllow: /\n${sitemap}`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
