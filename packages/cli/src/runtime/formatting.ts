import type { IFormatterDefinition, ILintResult, IPluginDefinition } from '@uiaudit/core';
import { CliUsageError } from '../utils/index';

export const availableFormatters = (plugins: readonly IPluginDefinition[]): IFormatterDefinition[] =>
  plugins.flatMap((plugin) => plugin.formatters ?? []);

export const findFormatter = (id: string, plugins: readonly IPluginDefinition[]): IFormatterDefinition => {
  const formatters = availableFormatters(plugins);
  const formatter = formatters.find((candidate) => candidate.id === id);

  if (!formatter) {
    throw new CliUsageError(`Unknown format '${id}'. Available: ${formatters.map((f) => f.id).join(', ')}.`);
  }

  return formatter;
};

export const formatResult = async (
  result: ILintResult,
  formatId: string,
  plugins: readonly IPluginDefinition[],
  context: { cwd: string; color: boolean; outDir?: string },
): Promise<string> => findFormatter(formatId, plugins).format(result, context);
