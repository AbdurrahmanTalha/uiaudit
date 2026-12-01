import type { TSeverity } from './node.types';
import type { IPluginDefinition, IRuleDefinition, TVisitorFn } from './plugin.types';
import type { IResolvedRule } from './resolve.types';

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
