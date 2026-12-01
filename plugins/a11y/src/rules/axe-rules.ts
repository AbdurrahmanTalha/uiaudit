import type { IAxeViolation } from '@uiaudit/core';
import {
  AXE_CATCH_ALL_RULE_ID,
  AXE_RULE_SPECS,
  BUTTON_NAME_SPEC,
  COLOR_CONTRAST_SPEC,
  IMAGE_ALT_SPEC,
  LABEL_SPEC,
  LINK_NAME_SPEC,
  TARGET_SIZE_AXE_IDS,
} from '../constants/index.js';
import { createAxeRule, createMappedAxeRule } from './create-axe-rule.js';

export const colorContrast = createMappedAxeRule(COLOR_CONTRAST_SPEC);
export const buttonName = createMappedAxeRule(BUTTON_NAME_SPEC);
export const linkName = createMappedAxeRule(LINK_NAME_SPEC);
export const imageAlt = createMappedAxeRule(IMAGE_ALT_SPEC);
export const fieldLabel = createMappedAxeRule(LABEL_SPEC);

const dedicatedAxeIds = new Set([...AXE_RULE_SPECS.flatMap((spec) => spec.axeIds), ...TARGET_SIZE_AXE_IDS]);

const isUnmapped = (violation: IAxeViolation): boolean => !dedicatedAxeIds.has(violation.id);

export const axeCatchAll = createAxeRule({
  spec: {
    id: AXE_CATCH_ALL_RULE_ID,
    axeIds: [],
    description: 'Other axe-core accessibility violations.',
    why: 'axe-core found an accessibility barrier that the dedicated a11y rules do not cover.',
  },
  matches: isUnmapped,
  showAxeId: true,
});
