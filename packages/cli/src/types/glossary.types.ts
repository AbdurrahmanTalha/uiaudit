import type { z } from 'zod';
import type { glossaryClusterSchema, glossaryReviewSchema } from '../validators/glossary.validators.js';

export type TGlossaryCluster = z.infer<typeof glossaryClusterSchema>;
export type TGlossaryReview = z.infer<typeof glossaryReviewSchema>;

export interface IAcceptOptions {
  cwd: string;
  clusterId: string;
  contextPath: string;
  distinct: boolean;
  canonical?: string;
}

export interface IAcceptOutcome {
  cluster: TGlossaryCluster;
  contextPath: string;
  mode: 'glossary' | 'distinct';
}
