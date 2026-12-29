import type { TRuleRequirement, TSeverity, TViewportPreset, TVisitorTarget } from '../types/index';

export const MOVED_CONTEXT_KEYS = ['pages', 'flows', 'baseUrl'];
export const CORE_VERSION = '0.3.0';
export const CORE_PLUGIN_NAME = 'core';
export const CORE_PREFIX = 'core';
export const UNUSED_SUPPRESSION_RULE_ID = 'core/unused-suppression';
export const RULE_ERROR_RULE_ID = 'core/rule-error';
export const AUTH_EXPIRED_RULE_ID = 'core/auth-expired';
export const CORE_RULE_IDS: readonly string[] = [UNUSED_SUPPRESSION_RULE_ID, RULE_ERROR_RULE_ID, AUTH_EXPIRED_RULE_ID];
export const ZERO_CONFIG_PRESET = 'recommended';
export const DEFAULT_VIEWPORTS: readonly TViewportPreset[] = ['desktop'];
export const DEFAULT_OUT_DIR = '.uiaudit/out';
export const ANALYZER_CACHE_FOLDER = 'analyzers';
export const MEMORY_CACHE_LIMIT = 64;
export const SEVERITY_RANK: Record<TSeverity, number> = { error: 0, warning: 1, info: 2 };
export const REQUIREMENT_LABELS: Record<TRuleRequirement, string> = {
  context: 'a context file (uiaudit.context.yaml)',
  flows: 'flows (add them to the flows source in your config)',
  states: 'captured interaction states (enable capture.states)',
};
export const ALL_RULES_MARKER = '*';
export const ALL_RULES_MARKERS: readonly string[] = [ALL_RULES_MARKER, 'all'];
export const NEVER_BASELINED_RULE_IDS: readonly string[] = [RULE_ERROR_RULE_ID, AUTH_EXPIRED_RULE_ID];
export const VISITOR_TARGETS: readonly TVisitorTarget[] = ['node', 'text', 'page', 'flow'];
export const SITE_END_KEY = 'siteEnd';
export const CAPTURE_NOTICE_PREFIX = 'Capture ';
export const EXIT_RUN_FAILURE = 2;

export const LOCAL_ROOT_SEGMENT = '__root__';
