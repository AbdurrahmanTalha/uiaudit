import type { IPreset } from '@uiaudit/core';
import {
  AXE_CATCH_ALL_RULE_ID,
  BUTTON_NAME_RULE_ID,
  COLOR_CONTRAST_RULE_ID,
  IMAGE_ALT_RULE_ID,
  LABEL_RULE_ID,
  LINK_NAME_RULE_ID,
  TARGET_SIZE_RULE_ID,
} from './rule-id.constants.js';

export const RECOMMENDED_PRESET: IPreset = {
  rules: {
    [COLOR_CONTRAST_RULE_ID]: 'error',
    [BUTTON_NAME_RULE_ID]: 'error',
    [LINK_NAME_RULE_ID]: 'error',
    [IMAGE_ALT_RULE_ID]: 'error',
    [LABEL_RULE_ID]: 'error',
    [TARGET_SIZE_RULE_ID]: 'warn',
    [AXE_CATCH_ALL_RULE_ID]: 'error',
  },
};
