import type { z } from 'zod';
import type {
  abbreviationPolicySchema,
  flowDefSchema,
  glossaryEntrySchema,
  lockedRuleSchema,
  pageDefSchema,
  productContextSchema,
} from '../validators/context.validators.js';

export type TAbbreviationPolicy = z.infer<typeof abbreviationPolicySchema>;
export type TGlossaryEntry = z.infer<typeof glossaryEntrySchema>;
export type TLockedRule = z.infer<typeof lockedRuleSchema>;
export type TPageDef = z.infer<typeof pageDefSchema>;
export type TFlowDef = z.infer<typeof flowDefSchema>;
export type TProductContext = z.infer<typeof productContextSchema>;
export type TProductContextInput = z.input<typeof productContextSchema>;

export type TTextCase = 'sentence' | 'title' | 'upper';

export interface IVoicePolicy {
  buttonCase?: TTextCase;
  headingCase?: TTextCase;
  person?: 'you' | 'we';
}
