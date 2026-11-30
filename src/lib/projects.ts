import { getCollection } from 'astro:content';
import { getReleaseConfig } from '../../release.config.mjs';

export async function getProjects() {
  const projects = await getCollection('projects');
  const { localReview } = getReleaseConfig();
  const byId = new Map(projects.map((project) => [project.id, project]));
  const orders = new Set(projects.map(({ data }) => data.order));
  if (byId.size !== projects.length || orders.size !== projects.length) {
    throw new Error('Project slugs and display order must be unique.');
  }
  for (const { id, data, body, filePath } of projects) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || (data.detailStatus === 'case-study' && !body?.trim())) {
      throw new Error(`Invalid project slug or missing case study for "${id}".`);
    }
    const isolated = filePath?.replaceAll('\\', '/').startsWith('.review/private/projects/');
    if ((data.publication === 'review' && (!localReview || !isolated)) ||
        (data.publication === 'public' && (isolated || data.reviewEvidence))) {
      throw new Error(`Project "${id}" is stored outside its approved publication state.`);
    }
    if (new Set(data.related).size !== data.related.length ||
        data.related.some((slug) => slug === id || byId.get(slug)?.data.detailStatus !== 'case-study' ||
          (data.publication === 'public' && byId.get(slug)?.data.publication !== 'public'))) {
      throw new Error(`Related links for "${id}" must point to distinct case studies.`);
    }
  }
  return projects.sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id));
}

export async function getCaseStudies() {
  return (await getProjects()).filter(({ data }) => data.detailStatus === 'case-study');
}

export const projectContexts = {
  personal: 'Personal project',
  employer: 'Employer project',
  agency: 'Agency subcontract',
  client: 'Client project',
};
