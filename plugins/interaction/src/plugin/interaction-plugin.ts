import { API_VERSION, definePlugin } from '@uiaudit/core';
import {
  COMMUNICATIONAL_CATEGORY,
  INTERACTION_PLUGIN_NAME,
  INTERACTION_PREFIXES,
  RECOMMENDED_PRESET,
} from '../constants/index';
import {
  brokenStep,
  cursorAffordance,
  inconsistentHover,
  labelContinuity,
  missingFocus,
  navPositionShift,
  primaryAction,
} from '../rules/index';

export const interactionPlugin = definePlugin({
  name: INTERACTION_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: INTERACTION_PREFIXES,
  categories: [COMMUNICATIONAL_CATEGORY],
  rules: [
    missingFocus,
    inconsistentHover,
    cursorAffordance,
    navPositionShift,
    primaryAction,
    brokenStep,
    labelContinuity,
  ],
  presets: { recommended: RECOMMENDED_PRESET },
});
