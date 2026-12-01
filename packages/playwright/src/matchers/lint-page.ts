import type { Page } from 'playwright';
import { snapshotPage } from '@uiaudit/capture';
import { resolveRunConfig } from '@uiaudit/cli';
import { idFromUrl, lint, loadContext } from '@uiaudit/core';
import type { IEngineRun, IUiauditConfig } from '@uiaudit/core';
import type { IToBeConsistentOptions } from '../types/index.js';
import { currentViewport } from '../utils/index.js';

const configWithRules = (config: IUiauditConfig, options: IToBeConsistentOptions): IUiauditConfig => ({
  ...config,
  rules: { ...config.rules, ...options.rules },
  ...(options.maxWarnings !== undefined ? { maxWarnings: options.maxWarnings } : {}),
});

export const lintPage = async (page: Page, options: IToBeConsistentOptions = {}): Promise<IEngineRun> => {
  const cwd = options.cwd ?? process.cwd();
  const runConfig = await resolveRunConfig(cwd, options.configPath);
  const config = configWithRules(runConfig.config, options);
  const context = config.context ? await loadContext(config.context, cwd) : null;
  const snapshot = await snapshotPage(page, {
    pageId: options.pageId ?? idFromUrl(page.url()),
    viewport: currentViewport(page, options.viewport),
    extractors: runConfig.plugins.flatMap((plugin) => plugin.extractors ?? []),
    context,
    screenshots: false,
    states: options.states ?? true,
    a11y: true,
  });
  return lint({
    cwd,
    config,
    context,
    snapshots: { pages: [snapshot] },
    baselinePath: false,
    ai: runConfig.zeroConfig ? false : options.ai ?? false,
  });
};
