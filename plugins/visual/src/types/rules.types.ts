import type { z } from 'zod';
import type {
  colorNearDuplicateOptionsSchema,
  componentDriftOptionsSchema,
  nearAlignmentOptionsSchema,
  siblingSpacingOptionsSchema,
  spacingOffScaleOptionsSchema,
  typeScaleSprawlOptionsSchema,
} from '../validators/index.js';

export type TColorNearDuplicateOptions = z.output<typeof colorNearDuplicateOptionsSchema>;
export type TSpacingOffScaleOptions = z.output<typeof spacingOffScaleOptionsSchema>;
export type TTypeScaleSprawlOptions = z.output<typeof typeScaleSprawlOptionsSchema>;
export type TComponentDriftOptions = z.output<typeof componentDriftOptionsSchema>;
export type TNearAlignmentOptions = z.output<typeof nearAlignmentOptionsSchema>;
export type TSiblingSpacingOptions = z.output<typeof siblingSpacingOptionsSchema>;

export type TSpacingProperty = 'padding' | 'margin' | 'gap';

export interface ISpacingViolation {
  property: string;
  value: number;
  suggestion: number;
}
