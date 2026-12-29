import { pageDefsOf } from '../sources/index';
import type {
  IPluginDefinition,
  ISourceConfig,
  ISourceContext,
  ISourceDefinition,
  ITarget,
  IUiauditConfig,
} from '../types/index';
import { describeZodError, UiauditConfigError } from '../utils/index';

const collectSources = (plugins: readonly IPluginDefinition[]): Map<string, ISourceDefinition<unknown>> => {
  const sources = new Map<string, ISourceDefinition<unknown>>();

  for (const plugin of plugins) {
    for (const source of plugin.sources ?? []) {
      if (sources.has(source.id)) {
        throw new UiauditConfigError(`Source '${source.id}' is defined by more than one plugin.`);
      }

      sources.set(source.id, source);
    }
  }

  return sources;
};

const sourceOptions = (source: ISourceDefinition<unknown>, config: ISourceConfig): unknown => {
  const { use, ...raw } = config;

  if (!source.options) {
    return raw;
  }

  const parsed = source.options.safeParse(raw);

  if (!parsed.success) {
    throw new UiauditConfigError(`Invalid options for source '${use}': ${describeZodError(parsed.error)}`);
  }

  return parsed.data;
};

const uniqueById = (targets: ITarget[]): ITarget[] => {
  const byId = new Map<string, ITarget>();

  for (const target of targets) {
    if (!byId.has(target.id)) {
      byId.set(target.id, target);
    }
  }

  return [...byId.values()];
};

export const targetsFromSources = async (
  config: IUiauditConfig,
  plugins: readonly IPluginDefinition[],
  ctx: ISourceContext,
): Promise<ITarget[]> => {
  const sources = collectSources(plugins);
  const sourceContext = { ...ctx, pages: pageDefsOf(config) };
  const targets: ITarget[] = [];

  for (const sourceConfig of config.sources ?? []) {
    const source = sources.get(sourceConfig.use);

    if (!source) {
      throw new UiauditConfigError(
        `Unknown source '${sourceConfig.use}'. Available: ${[...sources.keys()].join(', ')}.`,
      );
    }

    targets.push(...(await source.targets(sourceOptions(source, sourceConfig), sourceContext)));
  }

  return uniqueById(targets);
};
