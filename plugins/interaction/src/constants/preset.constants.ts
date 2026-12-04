import type { IPreset } from '@uiaudit/core';
import {
  BROKEN_STEP_RULE_ID,
  CURSOR_RULE_ID,
  INCONSISTENT_HOVER_RULE_ID,
  LABEL_CONTINUITY_RULE_ID,
  MISSING_FOCUS_RULE_ID,
  NAV_POSITION_SHIFT_RULE_ID,
  PRIMARY_ACTION_RULE_ID,
} from './rule-id.constants.js';

export const RECOMMENDED_PRESET: IPreset = {
  rules: {
    [MISSING_FOCUS_RULE_ID]: 'error',
    [INCONSISTENT_HOVER_RULE_ID]: 'warn',
    [CURSOR_RULE_ID]: 'warn',
    [NAV_POSITION_SHIFT_RULE_ID]: 'warn',
    [PRIMARY_ACTION_RULE_ID]: 'warn',
    [BROKEN_STEP_RULE_ID]: 'error',
    [LABEL_CONTINUITY_RULE_ID]: 'warn',
  },
};
