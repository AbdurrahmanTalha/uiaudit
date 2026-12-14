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

const throwUnknownRule = (ruleId: string, where: string): never => {
  throw new UiauditConfigError(
    `Unknown rule '${ruleId}' in ${where}. Check the spelling, or load the plugin that provides it.`,
  );
};

const hasNoRuleConfig = (config: IUiauditConfig): boolean =>
  (config.extends ?? []).length === 0 && Object.keys(config.rules ?? {}).length === 0;

const getRecommendedPresets = (plugins: IPluginDefinition[]): string[] =>
  plugins
    .filter((plugin) => plugin.presets?.[ZERO_CONFIG_PRESET])
    .map((plugin) => presetKey(plugin.name, ZERO_CONFIG_PRESET));

const getPresetRules = (registry: IPluginRegistry, key: string): Record<string, TRuleSetting> => {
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

const addRuleSettings = (
  settings: TRuleSettingMap,
  rules: Record<string, TRuleSetting>,
  registry: IPluginRegistry,
  onUnknownRule: (ruleId: string) => void,
): void => {
  for (const [ruleId, setting] of Object.entries(rules)) {
    if (!registry.rules.has(ruleId)) {
      onUnknownRule(ruleId);
      continue;
    }

    settings.set(ruleId, mergeRuleSetting(settings.get(ruleId), parseRuleSetting(setting)));
  }
};

const collectRuleSettings = (config: IUiauditConfig, registry: IPluginRegistry, notices: string[]): TRuleSettingMap => {
  const settings: TRuleSettingMap = new Map();
  const presets = hasNoRuleConfig(config) ? getRecommendedPresets(registry.plugins) : (config.extends ?? []);

  for (const preset of presets) {
    addRuleSettings(settings, getPresetRules(registry, preset), registry, (ruleId) =>
      notices.push(`Preset '${preset}' mentions unknown rule '${ruleId}'; ignoring it.`),
    );
  }

  addRuleSettings(settings, config.rules ?? {}, registry, (ruleId) => throwUnknownRule(ruleId, 'config.rules'));

  return settings;
};

const turnOnCoreRules = (settings: TRuleSettingMap, registry: IPluginRegistry): void => {
  for (const ruleId of CORE_RULE_IDS) {
    const entry = registry.rules.get(ruleId);

    if (entry && !settings.has(ruleId)) {
      settings.set(ruleId, { level: entry.rule.meta.defaultSeverity });
    }
  }
};

const keepOnlyRules = (settings: TRuleSettingMap, registry: IPluginRegistry, onlyRules: readonly string[]): void => {
  for (const ruleId of onlyRules) {
    const entry = registry.rules.get(ruleId) ?? throwUnknownRule(ruleId, 'the rule filter');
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

const checkOverrideRulesExist = (config: IUiauditConfig, registry: IPluginRegistry): void => {
  for (const override of config.overrides ?? []) {
    for (const ruleId of Object.keys(override.rules)) {
      if (!registry.rules.has(ruleId)) {
        throwUnknownRule(ruleId, 'config.overrides');
      }
    }
  }
};

const parseRuleOptions = (entry: IRuleEntry, options: Record<string, unknown> | undefined): unknown => {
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

const createVariant = (entry: IRuleEntry, setting: IParsedRuleSetting, pages: string[] | null): IRuleVariant => ({
  level: setting.level,
  options: parseRuleOptions(entry, setting.options),
  pages,
});

const getOverrideVariants = (
  config: IUiauditConfig,
  entry: IRuleEntry,
  baseSetting: IParsedRuleSetting | undefined,
): IRuleVariant[] =>
  (config.overrides ?? []).flatMap((override) => {
    const setting = override.rules[entry.rule.meta.id];

    if (setting === undefined) {
      return [];
    }

    return [createVariant(entry, mergeRuleSetting(baseSetting, parseRuleSetting(setting)), override.pages)];
  });

const getConfiguredRuleIds = (config: IUiauditConfig, settings: TRuleSettingMap, hasOnlyRules: boolean): string[] => {
  const overrideRuleIds = hasOnlyRules
    ? []
    : (config.overrides ?? []).flatMap((override) => Object.keys(override.rules));

  return [...new Set([...settings.keys(), ...overrideRuleIds])];
};

const resolveRule = (
  config: IUiauditConfig,
  entry: IRuleEntry,
  setting: IParsedRuleSetting | undefined,
): IResolvedRule => ({
  rule: entry.rule,
  plugin: entry.plugin,
  variants: [createVariant(entry, setting ?? { level: 'off' }, null), ...getOverrideVariants(config, entry, setting)],
});

const isTurnedOn = (resolved: IResolvedRule): boolean => resolved.variants.some((variant) => variant.level !== 'off');

const isFromAllowedPlugin = (resolved: IResolvedRule, onlyPlugins?: readonly string[]): boolean =>
  !onlyPlugins || CORE_RULE_IDS.includes(resolved.rule.meta.id) || onlyPlugins.includes(resolved.plugin.name);

export const resolveRulesFromRegistry = (
  config: IUiauditConfig,
  registry: IPluginRegistry,
  options: IResolveRulesOptions = {},
): IResolvedRuleSet => {
  const notices: string[] = [];
  const hasOnlyRules = Boolean(options.onlyRules?.length);

  checkOverrideRulesExist(config, registry);

  const settings = collectRuleSettings(config, registry, notices);

  turnOnCoreRules(settings, registry);

  if (hasOnlyRules) {
    keepOnlyRules(settings, registry, options.onlyRules ?? []);
  }

  const rules = getConfiguredRuleIds(config, settings, hasOnlyRules)
    .map((ruleId) => resolveRule(config, registry.rules.get(ruleId) as IRuleEntry, settings.get(ruleId)))
    .filter(isTurnedOn)
    .filter((rule) => isFromAllowedPlugin(rule, options.onlyPlugins));

  return { rules, notices };
};

export const resolveRules = (
  config: IUiauditConfig,
  plugins: readonly IPluginDefinition[],
  options: IResolveRulesOptions = {},
): IResolvedRuleSet => resolveRulesFromRegistry(config, buildPluginRegistry(plugins), options);
