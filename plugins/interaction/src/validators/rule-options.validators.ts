import { z } from 'zod';
import { FOCUS_INDICATOR_PROPERTIES, NAV_LANDMARK_ROLES, POINTER_ROLES } from '../constants/index.js';

export const missingFocusOptionsSchema = z.object({
  indicators: z.array(z.string()).default(FOCUS_INDICATOR_PROPERTIES),
});

export const inconsistentHoverOptionsSchema = z.object({
  minGroupSize: z.number().int().min(2).default(2),
});

export const cursorOptionsSchema = z.object({
  pointerRoles: z.array(z.string()).default(POINTER_ROLES),
  checkNonInteractive: z.boolean().default(true),
});

export const navPositionShiftOptionsSchema = z.object({
  tolerance: z.number().min(0).default(2),
  landmarks: z.array(z.string()).default(NAV_LANDMARK_ROLES),
});

export const primaryActionOptionsSchema = z.object({
  max: z.number().int().min(1).default(1),
  dominanceRatio: z.number().min(0).max(1).default(0.75),
  minFillContrast: z.number().min(0).max(1).default(0.12),
  minButtons: z.number().int().min(1).default(2),
});

export const brokenStepOptionsSchema = z.object({
  detectNoChange: z.boolean().default(true),
});

export const labelContinuityOptionsSchema = z.object({
  ignoreWords: z.array(z.string()).default([]),
  synonyms: z.array(z.array(z.string()).min(2)).default([]),
});
