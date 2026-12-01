import type { IRuleDefinition } from '@uiaudit/core';
import { actionLabelDrift } from './action-label-drift';
import { casing } from './casing';
import { format } from './format';
import { glossary } from './glossary';
import { inclusive } from './inclusive';
import { labelDestination } from './label-destination';
import { length } from './length';
import { missingInfo } from './missing-info';
import { placeholderLabel } from './placeholder-label';
import { readability } from './readability';
import { termVariants } from './term-variants/index';
import { undefinedAbbreviation } from './undefined-abbreviation';
import { vagueLink } from './vague-link';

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
