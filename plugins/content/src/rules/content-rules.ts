import type { IRuleDefinition } from '@uiaudit/core';
import { actionLabelDrift } from './action-label-drift.js';
import { casing } from './casing.js';
import { format } from './format.js';
import { glossary } from './glossary.js';
import { inclusive } from './inclusive.js';
import { labelDestination } from './label-destination.js';
import { length } from './length.js';
import { missingInfo } from './missing-info.js';
import { placeholderLabel } from './placeholder-label.js';
import { readability } from './readability.js';
import { termVariants } from './term-variants/index.js';
import { undefinedAbbreviation } from './undefined-abbreviation.js';
import { vagueLink } from './vague-link.js';

export const contentRules: IRuleDefinition<any>[] = [
  termVariants,
  glossary,
  undefinedAbbreviation,
  actionLabelDrift,
  readability,
  length,
  vagueLink,
  labelDestination,
  placeholderLabel,
  casing,
  format,
  missingInfo,
  inclusive,
];
