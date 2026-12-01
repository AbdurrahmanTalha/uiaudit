import type { TRuleRequirement, TSeverity, TViewportPreset } from '../types/index.js';

export const CORE_VERSION = '0.1.0';
export const CORE_PLUGIN_NAME = 'core';
export const CORE_PREFIX = 'core';
export const UNUSED_SUPPRESSION_RULE_ID = 'core/unused-suppression';
export const RULE_ERROR_RULE_ID = 'core/rule-error';
export const AUTH_EXPIRED_RULE_ID = 'core/auth-expired';
export const CORE_RULE_IDS: readonly string[] = [UNUSED_SUPPRESSION_RULE_ID, RULE_ERROR_RULE_ID, AUTH_EXPIRED_RULE_ID];
export const AI_RULE_CONCURRENCY = 4;
export const DEFAULT_AI_SEVERITY_CEILING: TSeverity = 'warning';
export const ZERO_CONFIG_PRESET = 'recommended';
export const DEFAULT_VIEWPORTS: readonly TViewportPreset[] = ['desktop'];
export const DEFAULT_OUT_DIR = '.uiaudit/out';
export const ANALYZER_CACHE_FOLDER = 'analyzers';
export const MEMORY_CACHE_LIMIT = 64;
export const SEVERITY_RANK: Record<TSeverity, number> = { error: 0, warning: 1, info: 2 };
export const REQUIREMENT_LABELS: Record<TRuleRequirement, string> = {
  context: 'a context file (uiaudit.context.yaml)',
  flows: 'flows (define them in the context file)',
  states: 'captured interaction states (enable capture.states)',
  llm: 'an LLM (add the AI plugin and run with --ai)',
};
