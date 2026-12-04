import type { ILlmService } from './llm.types.js';
import type { TSeverity } from './node.types.js';
import type { IPluginDefinition, IRuleDefinition } from './plugin.types.js';

export type TRuleLevel = TSeverity | 'off';

export interface IParsedRuleSetting {
  level: TRuleLevel;
  options?: Record<string, unknown>;
}

export interface IRuleVariant {
  level: TRuleLevel;
  options: unknown;
  pages: string[] | null;
}

export interface IResolvedRule {
  rule: IRuleDefinition<any>;
  plugin: IPluginDefinition;
  variants: IRuleVariant[];
}

export interface IResolveRulesOptions {
  ai?: boolean;
  onlyRules?: string[];
  onlyPlugins?: string[];
}

export interface IResolvedRuleSet {
  rules: IResolvedRule[];
  notices: string[];
  aiEnabled: boolean;
  llm?: ILlmService;
}

export interface IRuleEntry {
  rule: IRuleDefinition<any>;
  plugin: IPluginDefinition;
}

export interface IPluginRegistry {
  plugins: IPluginDefinition[];
  rules: Map<string, IRuleEntry>;
  prefixOwners: Map<string, IPluginDefinition>;
}

export type TRuleSettingMap = Map<string, IParsedRuleSetting>;

export interface IPresetReference {
  pluginName: string;
  presetName: string;
}
