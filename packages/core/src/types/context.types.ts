import type { z } from 'zod';
import type {
  abbreviationPolicySchema,
  glossaryEntrySchema,
  lockedRuleSchema,
  productContextSchema,
} from '../validators/context.validators';

export type TAbbreviationPolicy = z.infer<typeof abbreviationPolicySchema>;
export type TGlossaryEntry = z.infer<typeof glossaryEntrySchema>;
export type TLockedRule = z.infer<typeof lockedRuleSchema>;
export type TProductContext = z.infer<typeof productContextSchema>;
export type TProductContextInput = z.input<typeof productContextSchema>;

export type TTextCase = 'sentence' | 'title' | 'upper';

export interface IVoicePolicy {
  buttonCase?: TTextCase;
  headingCase?: TTextCase;
  person?: 'you' | 'we';
}
