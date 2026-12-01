import { z } from 'zod';
import { NIELSEN_HEURISTICS } from '../constants/heuristics.constants.js';

export const contentReviewOptionsSchema = z.object({
  rewrites: z.boolean().default(true),
});

export const conceptReviewOptionsSchema = z.object({
  userStories: z.boolean().default(false),
});

export const heuristicsOptionsSchema = z.object({
  heuristics: z.array(z.string()).min(1).default([...NIELSEN_HEURISTICS]),
  examples: z.array(z.string()).optional(),
});

export const flowWalkthroughOptionsSchema = z.object({});
