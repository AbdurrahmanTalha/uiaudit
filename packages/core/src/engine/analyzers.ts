import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ANALYZER_CACHE_FOLDER, MEMORY_CACHE_LIMIT } from '../constants/index';
import type {
  IAnalyzerDefinition,
  IAnalyzerOutcome,
  IAnalyzerRunOptions,
  IAuditSession,
  ICacheLookup,
  ILlmService,
  IPluginDefinition,
  IResolvedRule,
  TProductContext,
} from '../types/index';
import { stableHash, UiauditConfigError } from '../utils/index';

const memoryCache = new Map<string, unknown>();

export const clearAnalyzerMemoryCache = (): void => memoryCache.clear();

export const collectAnalyzers = (plugins: readonly IPluginDefinition[]): Map<string, IAnalyzerDefinition<unknown>> => {
  const analyzers = new Map<string, IAnalyzerDefinition<unknown>>();
  for (const plugin of plugins) {
    for (const analyzer of plugin.analyzers ?? []) {
      if (analyzers.has(analyzer.id)) {
        throw new UiauditConfigError(`Analyzer '${analyzer.id}' is defined by more than one plugin.`);
      }
      analyzers.set(analyzer.id, analyzer);
    }
  }
  return analyzers;
};

export const analyzersUsedBy = (rules: readonly IResolvedRule[]): string[] => [
  ...new Set(rules.flatMap((resolved) => resolved.rule.meta.uses ?? [])),
];

export const orderAnalyzers = (
  requested: readonly string[],
  available: ReadonlyMap<string, IAnalyzerDefinition<unknown>>,
): IAnalyzerDefinition<unknown>[] => {
  const ordered: IAnalyzerDefinition<unknown>[] = [];
  const done = new Set<string>();
  const visiting: string[] = [];
  const visit = (id: string): void => {
    if (done.has(id)) {
      return;
    }
    if (visiting.includes(id)) {
      throw new UiauditConfigError(
        `Analyzer dependency cycle: ${[...visiting.slice(visiting.indexOf(id)), id].join(' -> ')}.`,
      );
    }
    const analyzer = available.get(id);
    if (!analyzer) {
      throw new UiauditConfigError(`Analyzer '${id}' is required but no loaded plugin provides it.`);
    }
    visiting.push(id);
    for (const dependency of analyzer.dependsOn ?? []) {
      visit(dependency);
    }
    visiting.pop();
    done.add(id);
    ordered.push(analyzer);
  };
  for (const id of requested) {
    visit(id);
  }
  return ordered;
};

const cacheKey = (sessionHash: string, analyzer: IAnalyzerDefinition<unknown>, settings: unknown): string =>
  stableHash(JSON.stringify([sessionHash, analyzer.id, analyzer.version ?? 0, settings ?? null]));

const isPlainJson = (value: unknown): boolean => {
  if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every(isPlainJson);
  }
  if (typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) {
    return false;
  }
  return Object.values(value as Record<string, unknown>).every(isPlainJson);
};

const rememberInMemory = (key: string, value: unknown): void => {
  if (memoryCache.size >= MEMORY_CACHE_LIMIT) {
    memoryCache.delete(memoryCache.keys().next().value as string);
  }
  memoryCache.set(key, value);
};

const diskPath = (cacheDir: string, key: string): string => join(cacheDir, ANALYZER_CACHE_FOLDER, `${key}.json`);

const readDisk = async (cacheDir: string | undefined, key: string): Promise<ICacheLookup> => {
  if (!cacheDir || !existsSync(diskPath(cacheDir, key))) {
    return { hit: false };
  }
  try {
    return { hit: true, value: JSON.parse(await readFile(diskPath(cacheDir, key), 'utf8')) };
  } catch {
    return { hit: false };
  }
};

const writeDisk = async (cacheDir: string | undefined, key: string, value: unknown): Promise<void> => {
  if (!cacheDir || !isPlainJson(value)) {
    return;
  }
  await mkdir(join(cacheDir, ANALYZER_CACHE_FOLDER), { recursive: true });
  await writeFile(diskPath(cacheDir, key), JSON.stringify(value));
};

const dependencyResults = (
  analyzer: IAnalyzerDefinition<unknown>,
  results: Record<string, unknown>,
): Record<string, unknown> => Object.fromEntries((analyzer.dependsOn ?? []).map((id) => [id, results[id]]));

const computeAnalyzer = async (
  analyzer: IAnalyzerDefinition<unknown>,
  session: IAuditSession,
  results: Record<string, unknown>,
  settings: Record<string, unknown>,
  llm: ILlmService | undefined,
): Promise<unknown> => {
  const context = { context: session.context as TProductContext | null, settings, ...(llm ? { llm } : {}) };
  return analyzer.run(session, dependencyResults(analyzer, results), context);
};

const cachedResult = async (key: string, cacheDir: string | undefined): Promise<ICacheLookup> => {
  if (memoryCache.has(key)) {
    return { hit: true, value: memoryCache.get(key) };
  }
  const fromDisk = await readDisk(cacheDir, key);
  if (fromDisk.hit) {
    rememberInMemory(key, fromDisk.value);
  }
  return fromDisk;
};

const toError = (error: unknown): Error => (error instanceof Error ? error : new Error(String(error)));

const runOneAnalyzer = async (
  analyzer: IAnalyzerDefinition<unknown>,
  session: IAuditSession,
  outcome: IAnalyzerOutcome,
  llm: ILlmService | undefined,
  options: IAnalyzerRunOptions,
): Promise<void> => {
  const failedDependency = (analyzer.dependsOn ?? []).find((id) => outcome.failures[id]);
  if (failedDependency) {
    outcome.failures[analyzer.id] = new Error(
      `Analyzer '${analyzer.id}' could not run because '${failedDependency}' failed.`,
    );
    return;
  }
  const settings = options.settings?.[analyzer.id] ?? {};
  const key = cacheKey(session.hash, analyzer, settings);
  const cached = await cachedResult(key, options.cacheDir);
  if (cached.hit) {
    outcome.results[analyzer.id] = cached.value;
    return;
  }
  try {
    const value = await computeAnalyzer(analyzer, session, outcome.results, settings, llm);
    outcome.results[analyzer.id] = value;
    rememberInMemory(key, value);
    await writeDisk(options.cacheDir, key, value);
  } catch (error) {
    outcome.failures[analyzer.id] = toError(error);
  }
};

export const runAnalyzers = async (
  session: IAuditSession,
  ordered: readonly IAnalyzerDefinition<unknown>[],
  llm: ILlmService | undefined,
  options: IAnalyzerRunOptions = {},
): Promise<IAnalyzerOutcome> => {
  const outcome: IAnalyzerOutcome = { results: {}, failures: {} };
  for (const analyzer of ordered) {
    await runOneAnalyzer(analyzer, session, outcome, llm, options);
  }
  return outcome;
};
