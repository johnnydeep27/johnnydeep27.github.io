import type { APIRoute, GetStaticPaths } from 'astro';
import { getReleaseConfig } from '../../release.config.mjs';
import { navigation } from '../data/profile';
import { getCaseStudies } from '../lib/projects';
import { siteUrl } from '../lib/site-metadata';

export const getStaticPaths: GetStaticPaths = () =>
  getReleaseConfig().indexable ? [{ params: { sitemap: 'sitemap' } }] : [];

export const GET: APIRoute = async ({ site }) => {
  if (!site) throw new Error('The production sitemap requires SITE_URL.');
  const projects = await getCaseStudies();
  const inquiry = getReleaseConfig().localInquiry ? ['project-inquiry/'] : [];
  const paths = ['', ...navigation.map(({ path }) => path), 'privacy/', ...inquiry, ...projects.map(({ id }) => `projects/${id}/`)];
  const urls = paths.map((path) => `<url><loc>${siteUrl(site, path)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
