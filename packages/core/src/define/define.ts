import type {
  IAnalyzerDefinition,
  IExtractorDefinition,
  IFormatterDefinition,
  IPluginDefinition,
  IRuleDefinition,
  ISourceDefinition,
  IUiauditConfig,
} from '../types/index.js';

export const defineRule = <O = Record<string, never>>(rule: IRuleDefinition<O>): IRuleDefinition<O> => rule;
export const defineAnalyzer = <T>(analyzer: IAnalyzerDefinition<T>): IAnalyzerDefinition<T> => analyzer;
export const defineExtractor = <T>(extractor: IExtractorDefinition<T>): IExtractorDefinition<T> => extractor;
export const defineSource = <O>(source: ISourceDefinition<O>): ISourceDefinition<O> => source;
export const defineFormatter = (formatter: IFormatterDefinition): IFormatterDefinition => formatter;
export const definePlugin = (plugin: IPluginDefinition): IPluginDefinition => plugin;
export const defineConfig = (config: IUiauditConfig): IUiauditConfig => config;
