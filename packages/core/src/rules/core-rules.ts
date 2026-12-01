import { AUTH_EXPIRED_RULE_ID, RULE_ERROR_RULE_ID, UNUSED_SUPPRESSION_RULE_ID } from '../constants/index.js';
import { defineRule } from '../define/index.js';

const reportedByEngine = () => ({});

export const unusedSuppressionRule = defineRule({
  meta: {
    id: UNUSED_SUPPRESSION_RULE_ID,
    category: 'core',
    description: 'An inline suppression no longer matches any issue.',
    defaultSeverity: 'warning',
    scope: 'site',
    docs: {
      why: 'Stale suppressions pile up and hide future regressions. Remove suppressions that no longer silence anything.',
      bad: '<div data-uiaudit-disable="spacing/off-scale">(no spacing issue here any more)</div>',
      good: '<div>…</div>',
    },
  },
  create: reportedByEngine,
});

export const ruleErrorRule = defineRule({
  meta: {
    id: RULE_ERROR_RULE_ID,
    category: 'core',
    description: 'A rule crashed while running; the rest of the run continued.',
    defaultSeverity: 'error',
    scope: 'site',
    docs: { why: 'A crashing rule checks nothing, so its part of the audit is missing. Fix or report the rule.' },
  },
  create: reportedByEngine,
});

export const authExpiredRule = defineRule({
  meta: {
    id: AUTH_EXPIRED_RULE_ID,
    category: 'core',
    description: 'A login session could not be resolved or verified, so logged-in pages were not audited.',
    defaultSeverity: 'error',
    scope: 'site',
    docs: { why: 'Auditing the login page instead of the real page gives misleading results. Log in again with `uiaudit auth login <profile>`.' },
  },
  create: reportedByEngine,
});

export const CORE_RULES = [unusedSuppressionRule, ruleErrorRule, authExpiredRule];
