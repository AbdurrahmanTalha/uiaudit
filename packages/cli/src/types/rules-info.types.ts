import type { IRuleDocs, TRuleFixable, TRuleRequirement, TRuleScope, TSeverity } from '@uiaudit/core';
import type { TRuleLevel } from '@uiaudit/core';

export interface IRuleOptionInfo {
  name: string;
  type: string;
  required: boolean;
  defaultValue?: unknown;
  description?: string;
}

export interface IRuleDescription {
  id: string;
  plugin: string;
  category: string;
  description: string;
  scope: TRuleScope;
  defaultSeverity: TSeverity;
  fixable: TRuleFixable | null;
  ai: boolean;
  docs: IRuleDocs;
  options: IRuleOptionInfo[];
  uses: string[];
  requires: TRuleRequirement[];
}

export interface IRuleListing {
  id: string;
  plugin: string;
  category: string;
  description: string;
  scope: TRuleScope;
  defaultSeverity: TSeverity;
  status: TRuleLevel;
  ai: boolean;
  fixable: TRuleFixable | null;
  requires: TRuleRequirement[];
}

export interface IRulesQuery {
  cwd: string;
  configPath?: string;
  ai?: boolean;
}

export interface IZodDefLike {
  typeName?: string;
  innerType?: IZodLike;
  schema?: IZodLike;
  type?: IZodLike;
  values?: readonly unknown[] | Record<string, unknown>;
  value?: unknown;
  options?: readonly IZodLike[];
  defaultValue?: () => unknown;
  shape?: () => Record<string, IZodLike>;
}

export interface IZodLike {
  _def: IZodDefLike;
  description?: string;
  safeParse(value: unknown): { success: boolean; data?: unknown };
}

export interface IUnwrappedSchema {
  inner: IZodLike;
  required: boolean;
  defaultValue?: unknown;
}
