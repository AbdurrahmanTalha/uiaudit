import { z } from 'zod';

export const glossaryClusterSchema = z.object({
  id: z.string(),
  canonical: z.string(),
  variants: z.array(z.string()).min(1),
  pages: z.array(z.string()).default([]),
  message: z.string().default(''),
});

export const glossaryReviewSchema = z.object({
  createdAt: z.string(),
  clusters: z.array(glossaryClusterSchema),
});

export const clusterVariantSchema = z.union([
  z.string(),
  z.object({ text: z.string() }).passthrough(),
  z.object({ term: z.string() }).passthrough(),
]);

export const clusterIssueDataSchema = z
  .object({
    clusterId: z.string().optional(),
    cluster: z.string().optional(),
    concept: z.string().optional(),
    canonical: z.string().optional(),
    suggested: z.string().optional(),
    variants: z.union([z.array(clusterVariantSchema), z.record(z.unknown())]).optional(),
  })
  .passthrough();
