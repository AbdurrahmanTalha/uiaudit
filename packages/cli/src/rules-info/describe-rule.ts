import type { IPluginDefinition, IRuleEntry } from '@uiaudit/core';
import type { IRuleDescription, IZodLike } from '../types/index';
import { CliUsageError } from '../utils/index';
import { describeOptions } from './zod-introspection';

export const allRules = (plugins: readonly IPluginDefinition[]): IRuleEntry[] =>
  plugins.flatMap((plugin) => (plugin.rules ?? []).map((rule) => ({ rule, plugin })));

export const findRule = (ruleId: string, plugins: readonly IPluginDefinition[]): IRuleEntry => {
  const rules = allRules(plugins);
  const match = rules.find((entry) => entry.rule.meta.id === ruleId);

  if (match) {
    return match;
  }

  const similar = rules
    .map((entry) => entry.rule.meta.id)
    .filter((id) => id.includes(ruleId.split('/').pop() ?? ruleId));

  const hint =
    similar.length > 0
      ? ` Did you mean: ${similar.slice(0, 5).join(', ')}?`
      : ' Run `uiaudit rules` to list every rule.';

  throw new CliUsageError(`Unknown rule '${ruleId}'.${hint}`);
};

export const describeRule = ({ rule, plugin }: IRuleEntry): IRuleDescription => {
  const meta = rule.meta;

  return {
    id: meta.id,
    plugin: plugin.name,
    category: String(meta.category),
    description: meta.description,
    scope: meta.scope,
    defaultSeverity: meta.defaultSeverity,
    fixable: meta.fixable ? 'suggestion' : null,
    docs: meta.docs,
    options: describeOptions(meta.options as unknown as IZodLike | undefined),
    uses: meta.uses ?? [],
    requires: meta.requires ?? [],
  };
};
