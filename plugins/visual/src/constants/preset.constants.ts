import type { IPreset } from '@uiaudit/core';
import { RULE_IDS } from './rules.constants';

export const RECOMMENDED_PRESET: IPreset = {
  rules: {
    [RULE_IDS.colorNearDuplicate]: 'warn',
    [RULE_IDS.spacingOffScale]: 'warn',
    [RULE_IDS.typeScaleSprawl]: 'warn',
    [RULE_IDS.componentDrift]: 'warn',
    [RULE_IDS.nearAlignment]: 'warn',
    [RULE_IDS.siblingSpacing]: 'warn',
  },
};
