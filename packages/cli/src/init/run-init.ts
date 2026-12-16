import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { ensureAuthGitignore } from '@uiaudit/capture';
import type { IPageSnapshot, IPluginDefinition, TProductContextInput } from '@uiaudit/core';
import { isConfigError } from '@uiaudit/core';
import { DEFAULT_CONFIG_FILE, DEFAULT_CONTEXT_FILE, TITLE_SEPARATOR_PATTERN } from '../constants/index';
import { defaultPlugins, resolveRunConfig, withBuiltinPlugins } from '../runtime/index';
import type { IInitDraft, IInitOptions, IInitOutcome, IPageDraft, TGlossaryDraft } from '../types/index';
import { projectRelative, writeTextFile } from '../utils/index';
import { captureForInit, initTargets, isUrlTarget } from './collect-snapshots';
import { draftGlossary } from './draft-glossary';
import { draftPages } from './draft-pages';
import { renderConfigSource, renderContextYaml } from './render-init-files';

const contextPages = (pages: IPageDraft[]): TProductContextInput['pages'] =>
  pages.map((page) => ({
    id: page.id,
    url: page.url,
    ...(page.title ? { purpose: page.title } : {}),
    ...(page.primaryAction ? { primaryAction: page.primaryAction } : {}),
  }));

const productFromTitles = (pages: IPageDraft[]): string =>
  pages
    .find((page) => page.title)
    ?.title.split(TITLE_SEPARATOR_PATTERN)[0]
    ?.trim() ?? '';

const buildContext = (
  pages: IPageDraft[],
  glossary: TGlossaryDraft[],
  baseUrl: string | undefined,
): TProductContextInput => ({
  product: { name: productFromTitles(pages), purpose: '', domain: '' },
  audience: { who: '', readingLevel: 8 },
  glossary,
  ...(baseUrl ? { baseUrl } : {}),
  pages: contextPages(pages),
});

const writeIfAllowed = async (path: string, content: string, force: boolean): Promise<boolean> => {
  if (existsSync(path) && !force) {
    return false;
  }

  await writeTextFile(path, content);

  return true;
};

const sourceFilesFor = (options: IInitOptions, snapshots: IPageSnapshot[]): string[] =>
  isUrlTarget(options.target)
    ? []
    : [
        ...new Set(
          snapshots.flatMap((snapshot) => (snapshot.file ? [projectRelative(options.cwd, snapshot.file)] : [])),
        ),
      ];

const pluginsForInit = async (cwd: string): Promise<IPluginDefinition[]> => {
  try {
    return (await resolveRunConfig(cwd)).plugins;
  } catch (error) {
    if (isConfigError(error)) {
      return withBuiltinPlugins(defaultPlugins());
    }

    throw error;
  }
};

export const runInit = async (options: IInitOptions): Promise<IInitOutcome> => {
  const plugins = await pluginsForInit(options.cwd);
  const baseUrl = isUrlTarget(options.target) ? new URL(options.target).origin : undefined;
  const snapshots = await captureForInit(await initTargets(options), plugins, options.cwd);
  const pages = draftPages(snapshots, baseUrl, options.cwd);
  const glossary = await draftGlossary(snapshots, plugins, options.cwd);

  const draft: IInitDraft = {
    context: buildContext(pages, glossary, baseUrl),
    sourceTargets: sourceFilesFor(options, snapshots),
    ...(baseUrl ? { baseUrl } : {}),
  };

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
  };
};
