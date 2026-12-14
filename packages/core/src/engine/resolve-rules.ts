import { CORE_RULE_IDS, ZERO_CONFIG_PRESET } from '../constants/index';
import type {
  IParsedRuleSetting,
  IPluginDefinition,
  IPluginRegistry,
  IResolvedRule,
  IResolvedRuleSet,
  IResolveRulesOptions,
  IRuleEntry,
  IRuleVariant,
  IUiauditConfig,
  TRuleSetting,
  TRuleSettingMap,
} from '../types/index';
import { describeZodError, UiauditConfigError } from '../utils/index';
import { buildPluginRegistry } from './plugin-registry';
import { mergeRuleSetting, parseRuleSetting, presetKey, splitPresetKey } from './rule-setting';

const isZeroConfig = (config: IUiauditConfig): boolean =>
  (config.extends ?? []).length === 0 && Object.keys(config.rules ?? {}).length === 0;

const recommendedPresetKeys = (plugins: IPluginDefinition[]): string[] =>
  plugins
    .filter((plugin) => plugin.presets?.[ZERO_CONFIG_PRESET])
    .map((plugin) => presetKey(plugin.name, ZERO_CONFIG_PRESET));

const findPreset = (registry: IPluginRegistry, key: string): Record<string, TRuleSetting> => {
  const { pluginName, presetName } = splitPresetKey(key);
  const plugin = registry.plugins.find((candidate) => candidate.name === pluginName);
  if (!plugin) {
    throw new UiauditConfigError(`Preset '${key}' refers to plugin '${pluginName}', which is not loaded.`);
  }
  const preset = plugin.presets?.[presetName];
  if (!preset) {
    throw new UiauditConfigError(`Plugin '${pluginName}' has no preset named '${presetName}'.`);
  }
  return preset.rules;
};

const applySettings = (
  target: TRuleSettingMap,
  settings: Record<string, TRuleSetting>,
  registry: IPluginRegistry,
  onUnknown: (ruleId: string) => void,
): void => {
  for (const [ruleId, setting] of Object.entries(settings)) {
    if (!registry.rules.has(ruleId)) {
      onUnknown(ruleId);
      continue;
    }
    target.set(ruleId, mergeRuleSetting(target.get(ruleId), parseRuleSetting(setting)));
  }
};

const failUnknownRule =
  (where: string) =>
  (ruleId: string): never => {
    throw new UiauditConfigError(
      `Unknown rule '${ruleId}' in ${where}. Check the spelling, or load the plugin that provides it.`,
    );
  };

const baseSettings = (config: IUiauditConfig, registry: IPluginRegistry, notices: string[]): TRuleSettingMap => {
  const settings: TRuleSettingMap = new Map();
  const presetKeys = isZeroConfig(config) ? recommendedPresetKeys(registry.plugins) : (config.extends ?? []);
  for (const key of presetKeys) {
    applySettings(settings, findPreset(registry, key), registry, (ruleId) =>
      notices.push(`Preset '${key}' mentions unknown rule '${ruleId}'; ignoring it.`),
    );
  }
  applySettings(settings, config.rules ?? {}, registry, failUnknownRule('config.rules'));
  return settings;
};

const enableCoreRules = (settings: TRuleSettingMap, registry: IPluginRegistry): void => {
  for (const ruleId of CORE_RULE_IDS) {
    const entry = registry.rules.get(ruleId);
    if (entry && !settings.has(ruleId)) {
      settings.set(ruleId, { level: entry.rule.meta.defaultSeverity });
    }
  }
};

const restrictToOnlyRules = (
  settings: TRuleSettingMap,
  registry: IPluginRegistry,
  onlyRules: readonly string[],
): void => {
  for (const ruleId of onlyRules) {
    const entry = registry.rules.get(ruleId) ?? failUnknownRule('the rule filter')(ruleId);
    const current = settings.get(ruleId);
    if (!current || current.level === 'off') {
      settings.set(ruleId, { ...current, level: entry.rule.meta.defaultSeverity });
    }
  }
  for (const ruleId of settings.keys()) {
    if (!onlyRules.includes(ruleId) && !CORE_RULE_IDS.includes(ruleId)) {
      settings.delete(ruleId);
    }
  }
};

const validateOptions = (entry: IRuleEntry, options: Record<string, unknown> | undefined): unknown => {
  const schema = entry.rule.meta.options;
  if (!schema) {
    return options ?? {};
  }
  const parsed = schema.safeParse(options ?? {});
  if (!parsed.success) {
    throw new UiauditConfigError(`Invalid options for rule '${entry.rule.meta.id}': ${describeZodError(parsed.error)}`);
  }
  return parsed.data;
};

const toVariant = (entry: IRuleEntry, setting: IParsedRuleSetting, pages: string[] | null): IRuleVariant => ({
  level: setting.level,
  options: validateOptions(entry, setting.options),
  pages,
});

const overrideVariants = (
  config: IUiauditConfig,
  registry: IPluginRegistry,
  ruleId: string,
  base: IParsedRuleSetting | undefined,
): IRuleVariant[] => {
  const entry = registry.rules.get(ruleId) as IRuleEntry;
  return (config.overrides ?? []).flatMap((override) => {
    const setting = override.rules[ruleId];
    if (setting === undefined) {
      return [];
    }
    return [toVariant(entry, mergeRuleSetting(base, parseRuleSetting(setting)), override.pages)];
  });
};

const validateOverrideRuleIds = (config: IUiauditConfig, registry: IPluginRegistry): void => {
  for (const override of config.overrides ?? []) {
    for (const ruleId of Object.keys(override.rules)) {
      if (!registry.rules.has(ruleId)) {
        failUnknownRule('config.overrides')(ruleId);
      }
    }
  }
};

const candidateRuleIds = (config: IUiauditConfig, settings: TRuleSettingMap, hasOnlyRules: boolean): string[] => {
  const fromOverrides = hasOnlyRules ? [] : (config.overrides ?? []).flatMap((override) => Object.keys(override.rules));
  return [...new Set([...settings.keys(), ...fromOverrides])];
};

const resolveOne = (
  config: IUiauditConfig,
  registry: IPluginRegistry,
  ruleId: string,
  base: IParsedRuleSetting | undefined,
): IResolvedRule => {
  const entry = registry.rules.get(ruleId) as IRuleEntry;
  const baseVariant = toVariant(entry, base ?? { level: 'off' }, null);
  return {
    rule: entry.rule,
    plugin: entry.plugin,
    variants: [baseVariant, ...overrideVariants(config, registry, ruleId, base)],
  };
};

const isEnabledSomewhere = (resolved: IResolvedRule): boolean =>
  resolved.variants.some((variant) => variant.level !== 'off');

const keepCoreOrPlugin = (resolved: IResolvedRule, onlyPlugins?: readonly string[]): boolean =>
  !onlyPlugins || CORE_RULE_IDS.includes(resolved.rule.meta.id) || onlyPlugins.includes(resolved.plugin.name);

const filterAiRules = (
  rules: IResolvedRule[],
  aiEnabled: boolean,
  zeroConfig: boolean,
  notices: string[],
): IResolvedRule[] => {
  const allowAi = aiEnabled && !zeroConfig;
  const skipped = rules.filter((resolved) => resolved.rule.meta.ai && !allowAi);
  if (skipped.length > 0) {
    notices.push(
      `Skipped ${skipped.length} AI rule(s) because AI is not enabled: ${skipped.map((r) => r.rule.meta.id).join(', ')}.`,
    );
  }
  return rules.filter((resolved) => !resolved.rule.meta.ai || allowAi);
};

const findLlm = (plugins: IPluginDefinition[]) => plugins.find((plugin) => plugin.llm)?.llm;

export const resolveRegistryRules = (
  config: IUiauditConfig,
  registry: IPluginRegistry,
  options: IResolveRulesOptions = {},
): IResolvedRuleSet => {
  const notices: string[] = [];
  const llm = findLlm(registry.plugins);
  if (options.ai === true && !llm) {
    notices.push('AI was requested, but no loaded plugin provides an LLM. Add the AI plugin to your config.');
  }
  const aiEnabled = (options.ai ?? true) && llm !== undefined;
  validateOverrideRuleIds(config, registry);
  const settings = baseSettings(config, registry, notices);
  enableCoreRules(settings, registry);
  if (options.onlyRules && options.onlyRules.length > 0) {
    restrictToOnlyRules(settings, registry, options.onlyRules);
  }
  const resolved = candidateRuleIds(config, settings, Boolean(options.onlyRules?.length))
    .map((ruleId) => resolveOne(config, registry, ruleId, settings.get(ruleId)))
    .filter(isEnabledSomewhere)
    .filter((rule) => keepCoreOrPlugin(rule, options.onlyPlugins));
  const rules = filterAiRules(resolved, aiEnabled, isZeroConfig(config) && !options.onlyRules?.length, notices);
  return llm ? { rules, notices, aiEnabled, llm } : { rules, notices, aiEnabled };
};

export const resolveRules = (
  config: IUiauditConfig,
  plugins: readonly IPluginDefinition[],
  options: IResolveRulesOptions = {},
): IResolvedRuleSet => resolveRegistryRules(config, buildPluginRegistry(plugins), options);
