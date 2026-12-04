import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ensureAuthGitignore } from '@uiaudit/capture';
import { isConfigError } from '@uiaudit/core';
import type { ILlmService, IPageSnapshot, IPluginDefinition, TProductContextInput } from '@uiaudit/core';
import { DEFAULT_CONFIG_FILE, DEFAULT_CONTEXT_FILE, TITLE_SEPARATOR_PATTERN } from '../constants/index.js';
import { defaultPlugins, resolveRunConfig, withBuiltinPlugins } from '../runtime/index.js';
import type { IInitDraft, IInitOptions, IInitOutcome, ILlmContextDraft, IPageDraft, TGlossaryDraft } from '../types/index.js';
import { projectRelative, writeTextFile } from '../utils/index.js';
import { captureForInit, initTargets, isUrlTarget } from './collect-snapshots.js';
import { draftGlossary } from './draft-glossary.js';
import { draftPages } from './draft-pages.js';
import { draftWithLlm } from './draft-with-llm.js';
import { renderConfigSource, renderContextYaml } from './render-init-files.js';

const mergePageDrafts = (pages: IPageDraft[], llmDraft: ILlmContextDraft | null): TProductContextInput['pages'] =>
  pages.map((page) => {
    const suggestion = llmDraft?.pages.find((candidate) => candidate.id === page.id);
    const purpose = suggestion?.purpose ?? page.title;
    const primaryAction = suggestion?.primaryAction ?? page.primaryAction;
    return { id: page.id, url: page.url, ...(purpose ? { purpose } : {}), ...(primaryAction ? { primaryAction } : {}) };
  });

const productFromTitles = (pages: IPageDraft[]): string => pages.find((page) => page.title)?.title.split(TITLE_SEPARATOR_PATTERN)[0]?.trim() ?? '';

const buildContext = (
  pages: IPageDraft[],
  glossary: TGlossaryDraft[],
  llmDraft: ILlmContextDraft | null,
  baseUrl: string | undefined,
): TProductContextInput => ({
  product: llmDraft?.product ?? { name: productFromTitles(pages), purpose: '', domain: '' },
  audience: llmDraft ? { who: llmDraft.audience.who, readingLevel: llmDraft.audience.readingLevel } : { who: '', readingLevel: 8 },
  glossary,
  ...(baseUrl ? { baseUrl } : {}),
  pages: mergePageDrafts(pages, llmDraft),
});

const tryLlmDraft = async (llm: ILlmService | undefined, snapshots: IPageSnapshot[], pages: IPageDraft[]): Promise<ILlmContextDraft | null> => {
  if (!llm) return null;
  try {
    return await draftWithLlm(llm, snapshots, pages);
  } catch {
    return null;
  }
};

const writeIfAllowed = async (path: string, content: string, force: boolean): Promise<boolean> => {
  if (existsSync(path) && !force) return false;
  await writeTextFile(path, content);
  return true;
};

const sourceFilesFor = (options: IInitOptions, snapshots: IPageSnapshot[]): string[] =>
  isUrlTarget(options.target)
    ? []
    : [...new Set(snapshots.flatMap((snapshot) => (snapshot.file ? [projectRelative(options.cwd, snapshot.file)] : [])))];

const pluginsForInit = async (cwd: string): Promise<IPluginDefinition[]> => {
  try {
    return (await resolveRunConfig(cwd)).plugins;
  } catch (error) {
    if (isConfigError(error)) return withBuiltinPlugins(defaultPlugins());
    throw error;
  }
};

export const runInit = async (options: IInitOptions): Promise<IInitOutcome> => {
  const plugins = await pluginsForInit(options.cwd);
  const baseUrl = isUrlTarget(options.target) ? new URL(options.target).origin : undefined;
  const snapshots = await captureForInit(await initTargets(options), plugins, options.cwd);
  const pages = draftPages(snapshots, baseUrl, options.cwd);
  const glossary = await draftGlossary(snapshots, plugins, options.cwd);
  const llm = options.ai === false ? undefined : plugins.find((plugin) => plugin.llm)?.llm;
  const llmDraft = await tryLlmDraft(llm, snapshots, pages);
  const draft: IInitDraft = { context: buildContext(pages, glossary, llmDraft, baseUrl), sourceTargets: sourceFilesFor(options, snapshots), ...(baseUrl ? { baseUrl } : {}) };
  const configPath = resolve(options.cwd, DEFAULT_CONFIG_FILE);
  const contextPath = resolve(options.cwd, DEFAULT_CONTEXT_FILE);
  return {
    configPath,
    contextPath,
    wroteConfig: await writeIfAllowed(configPath, renderConfigSource(draft, plugins), options.force),
    wroteContext: await writeIfAllowed(contextPath, renderContextYaml(draft.context), options.force),
    pages: pages.length,
    glossary: glossary.length,
    gitignoreUpdated: await ensureAuthGitignore(options.cwd),
    usedLlm: llmDraft !== null,
  };
};
