import { z } from 'zod';

export const criterionSchema = z.enum(['useful', 'clear', 'labeled', 'concise', 'consistent']);

export const criterionScoresSchema = z.object({
  useful: z.number().int().min(1).max(5).optional(),
  clear: z.number().int().min(1).max(5).optional(),
  labeled: z.number().int().min(1).max(5).optional(),
  concise: z.number().int().min(1).max(5).optional(),
  consistent: z.number().int().min(1).max(5).optional(),
});

export const unitIssueSchema = z.object({
  criterion: criterionSchema,
  problem: z.string(),
  why: z.string(),
});

export const unitReviewSchema = z.object({
  unitId: z.string(),
  scores: criterionScoresSchema,
  issues: z.array(unitIssueSchema),
  rewrite: z.string().optional(),
});

export const pageIssueSchema = z.object({
  problem: z.string(),
  why: z.string(),
  relatedUnitIds: z.array(z.string()),
});

export const contentReviewSchema = z.object({
  pageId: z.string(),
  units: z.array(unitReviewSchema),
  pageIssues: z.array(pageIssueSchema),
});

export const walkthroughQuestionSchema = z.enum(['knows-what-to-do', 'matches-trigger', 'has-needed-info', 'wording-continuity']);

export const walkthroughIssueSchema = z.object({
  question: walkthroughQuestionSchema,
  problem: z.string(),
  why: z.string(),
  nodeIds: z.array(z.string()),
  textIds: z.array(z.string()),
});

export const walkthroughStepSchema = z.object({
  stepIndex: z.number().int().min(0),
  pageId: z.string(),
  issues: z.array(walkthroughIssueSchema),
});

export const flowWalkthroughSchema = z.object({
  flow: z.string(),
  steps: z.array(walkthroughStepSchema),
});

export const conceptKindSchema = z.enum(['icon', 'term']);

export const conceptFindingSchema = z.object({
  nodeId: z.string(),
  kind: conceptKindSchema,
  observed: z.string(),
  expectedMeaning: z.string(),
  problem: z.string(),
  why: z.string(),
});

export const userStorySchema = z.object({
  story: z.string(),
  acceptanceCriteria: z.array(z.string()),
});

export const conceptReviewSchema = z.object({
  pageId: z.string(),
  concepts: z.array(conceptFindingSchema),
  userStories: z.array(userStorySchema),
});

export const heuristicSeveritySchema = z.enum(['minor', 'major', 'critical']);

export const heuristicFindingSchema = z.object({
  heuristic: z.string(),
  problem: z.string(),
  why: z.string(),
  severity: heuristicSeveritySchema,
  nodeIds: z.array(z.string()),
  textIds: z.array(z.string()),
});

export const heuristicsReviewSchema = z.object({
  pageId: z.string(),
  findings: z.array(heuristicFindingSchema),
});
