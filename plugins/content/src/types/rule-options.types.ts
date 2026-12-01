import type { z } from 'zod';
import type {
  casingOptionsSchema,
  formatOptionsSchema,
  inclusiveOptionsSchema,
  labelDestinationOptionsSchema,
  lengthLimitSchema,
  lengthOptionsSchema,
  readabilityOptionsSchema,
  termVariantsOptionsSchema,
  undefinedAbbreviationOptionsSchema,
  vagueLinkOptionsSchema,
} from '../validators/rule-options.validators.js';

export type TLengthLimit = z.infer<typeof lengthLimitSchema>;
export type TLengthOptions = z.infer<typeof lengthOptionsSchema>;
export type TReadabilityOptions = z.infer<typeof readabilityOptionsSchema>;
export type TVagueLinkOptions = z.infer<typeof vagueLinkOptionsSchema>;
export type TLabelDestinationOptions = z.infer<typeof labelDestinationOptionsSchema>;
export type TCasingOptions = z.infer<typeof casingOptionsSchema>;
export type TFormatOptions = z.infer<typeof formatOptionsSchema>;
export type TInclusiveOptions = z.infer<typeof inclusiveOptionsSchema>;
export type TUndefinedAbbreviationOptions = z.infer<typeof undefinedAbbreviationOptionsSchema>;
export type TTermVariantsOptions = z.infer<typeof termVariantsOptionsSchema>;
