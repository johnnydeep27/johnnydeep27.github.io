import { z } from 'astro/zod';

const score = z.tuple([z.number().min(0).max(100), z.number().min(0).max(100)]);
const seconds = z.tuple([z.number().positive(), z.number().positive()]);
const reviewSchema = z.object({
  pageSpeed: score,
  lcp: seconds,
  accessibility: score,
});

export function loadLocalReviewMetrics(input = process.env.PORTFOLIO_LOCAL_REVIEW_METRICS) {
  if (!input) return undefined;
  const { pageSpeed, lcp, accessibility } = reviewSchema.parse(JSON.parse(input));
  return [
    { label: 'Mobile PageSpeed', values: pageSpeed.map(String) },
    { label: 'Largest Contentful Paint (LCP)', values: lcp.map((value) => `${value} s`) },
    { label: 'Automated accessibility score', values: accessibility.map(String) },
  ];
}
