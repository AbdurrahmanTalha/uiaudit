import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { ICaptureOptions, ITarget } from '@uiaudit/core';
import { profileNameFor } from '../auth/index';
import type { StaticServerRegistry } from '../server/index';
import { baseUrlOf } from '../tasks/index';
import type { IResolvedTarget } from '../types/index';
import { hasScheme, resolveRootRelative } from '../utils/index';

const flowStartUrl = (target: ITarget, options: ICaptureOptions): string | undefined => {
  if (!target.flow) {
    return undefined;
  }

  if (target.flow.start) {
    return target.flow.start;
  }

  const firstPageId = target.flow.steps[0]?.page;

  return options.context?.pages.find((page) => page.id === firstPageId)?.url;
};

const isLocalHtmlPath = (rawUrl: string): boolean => rawUrl !== '' && !hasScheme(rawUrl) && /\.html?$/i.test(rawUrl);

const localFileFor = (target: ITarget, rawUrl: string, cwd: string): string | undefined => {
  if (target.file) {
    return resolve(cwd, target.file);
  }

  if (!isLocalHtmlPath(rawUrl)) {
    return undefined;
  }

  const candidate = resolve(cwd, rawUrl);

  return existsSync(candidate) ? candidate : undefined;
};

export const resolveTarget = async (
  target: ITarget,
  options: ICaptureOptions,
  servers: StaticServerRegistry,
): Promise<IResolvedTarget> => {
  const rawUrl = target.url || flowStartUrl(target, options) || '';
  const file = localFileFor(target, rawUrl, options.cwd);

  const profile = profileNameFor(
    target.flow?.profile !== undefined ? target.flow.profile : target.profile,
    options.auth,
  );

  if (file) {
    return { target, url: await servers.urlForFile(file, options.cwd), file: relative(options.cwd, file), profile };
  }

  const url = resolveRootRelative(rawUrl, baseUrlOf(options));

  if (!hasScheme(url)) {
    throw new Error(`Cannot resolve '${rawUrl}' for target '${target.id}'. Set baseUrl or use an absolute URL.`);
  }

  return { target, url, profile };
};
