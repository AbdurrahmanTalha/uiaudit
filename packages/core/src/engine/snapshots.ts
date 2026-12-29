import { join, resolve } from 'node:path';
import { resolveViewports } from '../config/index';
import { DEFAULT_OUT_DIR } from '../constants/index';
import type { ICaptureOptions, ICaptureResult, ICapturer, ISnapshotRequest, ITarget } from '../types/index';
import { UiauditConfigError } from '../utils/index';
import { targetsFromSources } from './targets';

const usesPrefix = (request: ISnapshotRequest, prefix: string): boolean =>
  request.enabledRules.some((resolved) => resolved.rule.meta.id.startsWith(`${prefix}/`));

const requiresStates = (request: ISnapshotRequest): boolean =>
  request.enabledRules.some((resolved) => resolved.rule.meta.requires?.includes('states'));

const optional = <K extends string, V>(key: K, value: V | undefined): Partial<Record<K, V>> =>
  (value === undefined ? {} : { [key]: value }) as Partial<Record<K, V>>;

export const captureOptionsFor = (request: ISnapshotRequest): ICaptureOptions => {
  const { options, plugins, context } = request;
  const config = options.config;
  const baseUrl = config.baseUrl ?? context?.baseUrl;

  return {
    cwd: options.cwd,
    viewports: resolveViewports(config.viewports),
    extractors: plugins.flatMap((plugin) => plugin.extractors ?? []),
    context,
    outDir: options.outDir ?? join(options.cwd, DEFAULT_OUT_DIR),
    states: config.capture?.states ?? requiresStates(request),
    a11y: usesPrefix(request, 'a11y'),
    ...optional('auth', config.auth),
    ...optional('cacheDir', config.cacheDir ? resolve(options.cwd, config.cacheDir) : undefined),
    ...optional('concurrency', config.capture?.concurrency),
    ...optional('timeoutMs', config.capture?.timeoutMs),
    ...optional('screenshots', config.capture?.screenshots),
    ...optional('allowHttpErrors', config.capture?.allowHttpErrors),
    ...optional('baseUrl', baseUrl),
    ...optional('logger', options.logger),
  };
};

const resolveTargets = async (request: ISnapshotRequest): Promise<ITarget[]> => {
  const { options, plugins, context } = request;

  if (options.targets && options.targets.length > 0) {
    return options.targets;
  }

  const baseUrl = options.config.baseUrl ?? context?.baseUrl;

  return targetsFromSources(options.config, plugins, { cwd: options.cwd, context, ...optional('baseUrl', baseUrl) });
};

const captureWith = async (capturer: ICapturer, request: ISnapshotRequest): Promise<ICaptureResult> => {
  const targets = await resolveTargets(request);

  if (targets.length === 0) {
    throw new UiauditConfigError(
      'Nothing to lint: pass files or URLs, or configure sources (or pages/flows in the context file).',
    );
  }

  return capturer.capture(targets, captureOptionsFor(request));
};

export const obtainSnapshots = async (request: ISnapshotRequest): Promise<ICaptureResult> => {
  const { snapshots, capturer } = request.options;

  if (snapshots) {
    return { pages: snapshots.pages, flows: snapshots.flows ?? [], errors: [] };
  }

  if (!capturer) {
    throw new UiauditConfigError('lint() needs either a capturer or pre-captured snapshots.');
  }

  return captureWith(capturer, request);
};
