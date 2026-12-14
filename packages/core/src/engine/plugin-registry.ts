import { API_VERSION } from '../constants/index';
import type { IPluginDefinition, IPluginRegistry, IRuleEntry } from '../types/index';
import { UiauditConfigError } from '../utils/index';
import { rulePrefix } from './rule-setting';

const assertApiVersion = (plugin: IPluginDefinition): void => {
  if (plugin.apiVersion === API_VERSION) {
    return;
  }

  throw new UiauditConfigError(
    `Plugin '${plugin.name}' was built for uiaudit plugin API v${plugin.apiVersion}, but this uiaudit supports v${API_VERSION}. ` +
      `Upgrade the plugin or uiaudit so the versions match.`,
  );
};

const uniquePlugins = (plugins: readonly IPluginDefinition[]): IPluginDefinition[] => {
  const byName = new Map<string, IPluginDefinition>();

  for (const plugin of plugins) {
    const existing = byName.get(plugin.name);

    if (existing && existing !== plugin) {
      throw new UiauditConfigError(`Two different plugins are named '${plugin.name}'.`);
    }

    byName.set(plugin.name, plugin);
  }

  return [...byName.values()];
};

const claimPrefixes = (plugin: IPluginDefinition, owners: Map<string, IPluginDefinition>): void => {
  for (const prefix of plugin.prefixes) {
    const owner = owners.get(prefix);

    if (owner) {
      throw new UiauditConfigError(
        `Plugins '${owner.name}' and '${plugin.name}' both claim the rule prefix '${prefix}'.`,
      );
    }

    owners.set(prefix, plugin);
  }
};

const registerRules = (plugin: IPluginDefinition, rules: Map<string, IRuleEntry>): void => {
  for (const rule of plugin.rules ?? []) {
    const id = rule.meta.id;

    if (!id.includes('/') || !plugin.prefixes.includes(rulePrefix(id))) {
      throw new UiauditConfigError(
        `Rule '${id}' in plugin '${plugin.name}' must be named 'prefix/name' with a prefix the plugin owns (${plugin.prefixes.join(', ')}).`,
      );
    }

    if (rules.has(id)) {
      throw new UiauditConfigError(`Rule '${id}' is defined twice.`);
    }

    rules.set(id, { rule, plugin });
  }
};

export const buildPluginRegistry = (input: readonly IPluginDefinition[]): IPluginRegistry => {
  const plugins = uniquePlugins(input);
  const prefixOwners = new Map<string, IPluginDefinition>();
  const rules = new Map<string, IRuleEntry>();

  for (const plugin of plugins) {
    assertApiVersion(plugin);
    claimPrefixes(plugin, prefixOwners);
    registerRules(plugin, rules);
  }

  return { plugins, rules, prefixOwners };
};
