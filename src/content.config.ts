import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { getReleaseConfig } from '../release.config.mjs';

const publicLink = z.object({
  label: z.string().min(1),
  url: z.url({ protocol: /^https$/ }),
});

const projects = defineCollection({
  loader: glob({
    pattern: [
      'src/content/projects/*.md',
      ...(getReleaseConfig().localReview ? ['.review/private/projects/*.md'] : []),
    ],
    generateId: ({ entry }) => entry.split('/').at(-1)!.replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    order: z.number().int(),
    featured: z.boolean().default(false),
    kind: z.string().min(1),
    context: z.enum(['personal', 'employer', 'agency', 'client']),
    projectType: z.enum(['toolkit', 'automation', 'cms', 'integration', 'static-site', 'full-stack']),
    platforms: z.array(z.string()).min(1),
    detailStatus: z.enum(['summary', 'case-study']),
    publication: z.enum(['public', 'review']),
    version: z.string().optional(),
    status: z.literal('In progress — Owner review').optional(),
    visual: z.literal('abstract-hospitality').optional(),
    reviewEvidence: z.literal('wordpress-performance').optional(),
    related: z.array(z.string()).default([]),
    links: z.array(publicLink.extend({ kind: z.enum(['ci', 'live']).optional() })).default([]),
    screenshots: z.array(z.object({
      path: z.string().regex(/^images\/projects\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/),
      alt: z.string().min(1),
      caption: z.string().min(1),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
    })).default([]),
    screenshotCredit: z.string().min(1).optional(),
    workflow: z.array(z.string().min(1)).default([]),
    workflowTitle: z.string().min(1).optional(),
    sources: z.array(publicLink.extend({ description: z.string().min(1) })).default([]),
    evidence: z.object({
      title: z.string().min(1),
      context: z.string().min(1),
      items: z.array(z.object({
        value: z.string().min(1),
        label: z.string().min(1),
      })).min(1),
    }).optional(),
  }),
});

export const collections = { projects };
