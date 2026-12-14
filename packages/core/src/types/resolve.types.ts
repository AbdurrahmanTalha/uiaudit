import type { ILlmService } from './llm.types';
import type { TSeverity } from './node.types';
import type { IPluginDefinition, IRuleDefinition } from './plugin.types';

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
  rule: IRuleDefinition<unknown>;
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
  rule: IRuleDefinition<unknown>;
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
