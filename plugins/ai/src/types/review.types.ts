import type { z } from 'zod';
import type {
  conceptFindingSchema,
  conceptReviewOptionsSchema,
  conceptReviewSchema,
  contentReviewOptionsSchema,
  contentReviewSchema,
  criterionSchema,
  flowWalkthroughOptionsSchema,
  flowWalkthroughSchema,
  heuristicFindingSchema,
  heuristicSeveritySchema,
  heuristicsOptionsSchema,
  heuristicsReviewSchema,
  pageIssueSchema,
  unitIssueSchema,
  unitReviewSchema,
  userStorySchema,
  walkthroughIssueSchema,
  walkthroughStepSchema,
} from '../validators/index.js';

export type TCriterion = z.infer<typeof criterionSchema>;
export type TUnitIssue = z.infer<typeof unitIssueSchema>;
export type TUnitReview = z.infer<typeof unitReviewSchema>;
export type TPageIssue = z.infer<typeof pageIssueSchema>;
export type TContentReview = z.infer<typeof contentReviewSchema>;
export type TWalkthroughIssue = z.infer<typeof walkthroughIssueSchema>;
export type TWalkthroughStep = z.infer<typeof walkthroughStepSchema>;
export type TFlowWalkthrough = z.infer<typeof flowWalkthroughSchema>;
export type TConceptFinding = z.infer<typeof conceptFindingSchema>;
export type TUserStory = z.infer<typeof userStorySchema>;
export type TConceptReview = z.infer<typeof conceptReviewSchema>;
export type THeuristicSeverity = z.infer<typeof heuristicSeveritySchema>;
export type THeuristicFinding = z.infer<typeof heuristicFindingSchema>;
export type THeuristicsReview = z.infer<typeof heuristicsReviewSchema>;
export type TContentReviewOptions = z.infer<typeof contentReviewOptionsSchema>;
export type TConceptReviewOptions = z.infer<typeof conceptReviewOptionsSchema>;
export type THeuristicsOptions = z.infer<typeof heuristicsOptionsSchema>;
export type TFlowWalkthroughOptions = z.infer<typeof flowWalkthroughOptionsSchema>;
