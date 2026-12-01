import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ANALYZER_CACHE_FOLDER, MEMORY_CACHE_LIMIT } from '../constants/index.js';
import type {
  IAnalyzerDefinition,
  IAnalyzerOutcome,
  IAnalyzerRunOptions,
  IAuditSession,
  ILlmService,
  IPluginDefinition,
  IResolvedRule,
  TProductContext,
} from '../types/index.js';
import { UiauditConfigError, stableHash } from '../utils/index.js';

const memoryCache = new Map<string, unknown>();

export const clearAnalyzerMemoryCache = (): void => memoryCache.clear();

export const collectAnalyzers = (plugins: readonly IPluginDefinition[]): Map<string, IAnalyzerDefinition<any>> => {
  const analyzers = new Map<string, IAnalyzerDefinition<any>>();
  for (const plugin of plugins) {
    for (const analyzer of plugin.analyzers ?? []) {
      if (analyzers.has(analyzer.id)) throw new UiauditConfigError(`Analyzer '${analyzer.id}' is defined by more than one plugin.`);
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
  available: ReadonlyMap<string, IAnalyzerDefinition<any>>,
): IAnalyzerDefinition<any>[] => {
  const ordered: IAnalyzerDefinition<any>[] = [];
  const done = new Set<string>();
  const visiting: string[] = [];
  const visit = (id: string): void => {
    if (done.has(id)) return;
    if (visiting.includes(id)) {
      throw new UiauditConfigError(`Analyzer dependency cycle: ${[...visiting.slice(visiting.indexOf(id)), id].join(' -> ')}.`);
    }
    const analyzer = available.get(id);
    if (!analyzer) throw new UiauditConfigError(`Analyzer '${id}' is required but no loaded plugin provides it.`);
    visiting.push(id);
    for (const dependency of analyzer.dependsOn ?? []) visit(dependency);
    visiting.pop();
    done.add(id);
    ordered.push(analyzer);
  };
  for (const id of requested) visit(id);
  return ordered;
};

const cacheKey = (sessionHash: string, analyzer: IAnalyzerDefinition<any>, settings: unknown): string =>
  stableHash(JSON.stringify([sessionHash, analyzer.id, analyzer.version ?? 0, settings ?? null]));

const isPlainJson = (value: unknown): boolean => {
  if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isPlainJson);
  if (typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  return Object.values(value as Record<string, unknown>).every(isPlainJson);
};

const rememberInMemory = (key: string, value: unknown): void => {
  if (memoryCache.size >= MEMORY_CACHE_LIMIT) memoryCache.delete(memoryCache.keys().next().value as string);
  memoryCache.set(key, value);
};

const diskPath = (cacheDir: string, key: string): string => join(cacheDir, ANALYZER_CACHE_FOLDER, `${key}.json`);

const readDisk = async (cacheDir: string | undefined, key: string): Promise<{ hit: boolean; value?: unknown }> => {
  if (!cacheDir || !existsSync(diskPath(cacheDir, key))) return { hit: false };
  try {
    return { hit: true, value: JSON.parse(await readFile(diskPath(cacheDir, key), 'utf8')) };
  } catch {
    return { hit: false };
  }
};

const writeDisk = async (cacheDir: string | undefined, key: string, value: unknown): Promise<void> => {
  if (!cacheDir || !isPlainJson(value)) return;
  await mkdir(join(cacheDir, ANALYZER_CACHE_FOLDER), { recursive: true });
  await writeFile(diskPath(cacheDir, key), JSON.stringify(value));
};

const dependencyResults = (analyzer: IAnalyzerDefinition<any>, results: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries((analyzer.dependsOn ?? []).map((id) => [id, results[id]]));

const computeAnalyzer = async (
  analyzer: IAnalyzerDefinition<any>,
  session: IAuditSession,
  results: Record<string, unknown>,
  settings: Record<string, unknown>,
  llm: ILlmService | undefined,
): Promise<unknown> => {
  const context = { context: session.context as TProductContext | null, settings, ...(llm ? { llm } : {}) };
  return analyzer.run(session, dependencyResults(analyzer, results), context);
};

export const runAnalyzers = async (
  session: IAuditSession,
  ordered: readonly IAnalyzerDefinition<any>[],
  llm: ILlmService | undefined,
  options: IAnalyzerRunOptions = {},
): Promise<IAnalyzerOutcome> => {
  const results: Record<string, unknown> = {};
  const failures: Record<string, Error> = {};
  for (const analyzer of ordered) {
    const failedDependency = (analyzer.dependsOn ?? []).find((id) => failures[id]);
    if (failedDependency) {
      failures[analyzer.id] = new Error(`Analyzer '${analyzer.id}' could not run because '${failedDependency}' failed.`);
      continue;
    }
    const settings = options.settings?.[analyzer.id] ?? {};
    const key = cacheKey(session.hash, analyzer, settings);
    if (memoryCache.has(key)) {
      results[analyzer.id] = memoryCache.get(key);
      continue;
    }
    const cached = await readDisk(options.cacheDir, key);
    if (cached.hit) {
      results[analyzer.id] = cached.value;
      rememberInMemory(key, cached.value);
      continue;
    }
    try {
      const value = await computeAnalyzer(analyzer, session, results, settings, llm);
      results[analyzer.id] = value;
      rememberInMemory(key, value);
      await writeDisk(options.cacheDir, key, value);
    } catch (error) {
      failures[analyzer.id] = error instanceof Error ? error : new Error(String(error));
    }
  }
  return { results, failures };
};
