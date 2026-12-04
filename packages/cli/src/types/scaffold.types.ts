import type { TRuleScope } from '@uiaudit/core';

export interface IScaffoldFile {
  path: string;
  content: string;
}

export interface IRuleNames {
  id: string;
  prefix: string;
  name: string;
  fileName: string;
  ruleConst: string;
  schemaConst: string;
  optionsType: string;
  scope: TRuleScope;
}

export interface IPluginNames {
  name: string;
  packageName: string;
  pluginConst: string;
  prefixConst: string;
  nameConst: string;
}

export interface IScaffoldResult {
  written: string[];
  updated: string[];
  skipped: string[];
}

export interface IRuleScopeTemplate {
  category: string;
  description: string;
  why: string;
  good: string;
  bad: string;
  optionsSchema: string;
  visitor: string[];
  valid: string[];
  invalid: string[];
}
