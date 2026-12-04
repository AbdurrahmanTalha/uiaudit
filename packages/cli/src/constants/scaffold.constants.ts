import type { TRuleScope } from '@uiaudit/core';

export const RULE_SCOPES: readonly TRuleScope[] = ['node', 'text', 'page', 'flow', 'site'];
export const DEFAULT_RULE_SCOPE: TRuleScope = 'node';
export const PLUGIN_PACKAGE_PREFIX = 'uiaudit-plugin-';
export const EXAMPLE_RULE_NAME = 'example-rule';
export const SCAFFOLD_SOURCE_DIR = 'src';
export const SCAFFOLD_TEST_DIR = 'test';
export const SCAFFOLD_DOCS_DIR = 'docs/rules';
export const SCAFFOLD_FOLDERS: readonly string[] = ['rules', 'types', 'constants', 'validators'];
export const SCAFFOLD_DEPENDENCY_VERSION = '^0.1.0';
export const SCAFFOLD_ZOD_VERSION = '^3.24.1';
export const SCAFFOLD_VITEST_VERSION = '^2.1.8';
