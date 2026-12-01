import type { TSeverity } from './node.types.js';
import type { IPluginDefinition, IRuleDefinition, TVisitorFn } from './plugin.types.js';
import type { IResolvedRule } from './resolve.types.js';

export type TVisitorTarget = 'node' | 'text' | 'page' | 'flow';

export interface ISelectorFilter {
  key: string;
  values: string[] | null;
}

export interface IParsedSelectorKey {
  target: TVisitorTarget;
  filters: ISelectorFilter[];
}

export interface IVisitorEntry {
  target: TVisitorTarget;
  filters: ISelectorFilter[];
  fn: TVisitorFn<any>;
}

export interface IRuleInstance {
  ruleId: string;
  rule: IRuleDefinition<any>;
  plugin: IPluginDefinition;
  resolved: IResolvedRule;
  variantIndex: number;
  severity: TSeverity;
  options: unknown;
}
