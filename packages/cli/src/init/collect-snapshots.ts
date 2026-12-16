import { join } from 'node:path';
import { crawlSource, createCapturer } from '@uiaudit/capture';
import type { IPageSnapshot, IPluginDefinition, ITarget } from '@uiaudit/core';
import { DEFAULT_OUT_DIR, resolveTargetArgs, resolveViewports, URL_SCHEME_PATTERN } from '@uiaudit/core';
import { INIT_DEFAULT_DEPTH, INIT_DEFAULT_LIMIT } from '../constants/index';
import type { IInitOptions } from '../types/index';
import { CliUsageError } from '../utils/index';

export const isUrlTarget = (target: string): boolean => URL_SCHEME_PATTERN.test(target);

const crawlTargets = async (options: IInitOptions): Promise<ITarget[]> =>
  crawlSource.targets(
    { start: options.target, limit: options.limit ?? INIT_DEFAULT_LIMIT, depth: options.depth ?? INIT_DEFAULT_DEPTH },
    { cwd: options.cwd, context: null, baseUrl: new URL(options.target).origin },
  );

export const initTargets = async (options: IInitOptions): Promise<ITarget[]> => {
  const targets = isUrlTarget(options.target)
    ? await crawlTargets(options)
    : await resolveTargetArgs([options.target], options.cwd);

  if (targets.length === 0) {
    throw new CliUsageError(`Nothing to draft from: no pages found at ${options.target}.`);
  }

  return targets;
};

export const captureForInit = async (
  targets: ITarget[],
  plugins: readonly IPluginDefinition[],
  cwd: string,
): Promise<IPageSnapshot[]> => {
  const capturer = createCapturer();

  try {
    const result = await capturer.capture(targets, {
      cwd,
      viewports: resolveViewports(),
      extractors: plugins.flatMap((plugin) => plugin.extractors ?? []),
      context: null,
      outDir: join(cwd, DEFAULT_OUT_DIR),
      screenshots: false,
      states: false,
      a11y: false,
    });

    if (result.pages.length === 0) {
      throw new CliUsageError(`Could not capture any page: ${result.errors.map((error) => error.message).join('; ')}`);
    }

    return result.pages;
  } finally {
    await capturer.close();
  }
};
