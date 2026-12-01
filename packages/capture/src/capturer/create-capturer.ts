import type { Browser } from 'playwright';
import type { ICaptureOptions, ICaptureResult, ICapturer, ITarget } from '@uiaudit/core';
import { launchBrowser } from '../browser/index.js';
import { createSnapshotCache } from '../cache/index.js';
import { DEFAULT_CONCURRENCY } from '../constants/index.js';
import { runFlowTask } from '../flows/index.js';
import { StaticServerRegistry } from '../server/index.js';
import type { ICaptureRun, ICaptureTask, IResolvedTarget } from '../types/index.js';
import { errorMessage, runPool } from '../utils/index.js';
import { capturePageTask } from './capture-page.js';
import { resolveProfiles } from './resolve-profiles.js';
import { resolveTarget } from './resolve-targets.js';

const resolveAllTargets = async (
  targets: ITarget[],
  options: ICaptureOptions,
  servers: StaticServerRegistry,
  run: Pick<ICaptureRun, 'errors'>,
): Promise<IResolvedTarget[]> => {
  const resolved: IResolvedTarget[] = [];
  for (const target of targets) {
    try {
      resolved.push(await resolveTarget(target, options, servers));
    } catch (error) {
      run.errors.push({ code: 'navigation-failed', message: errorMessage(error), target: target.id });
    }
  }
  return resolved;
};

const tasksFor = (targets: IResolvedTarget[], options: ICaptureOptions): ICaptureTask[] =>
  targets.flatMap((resolved) => options.viewports.map((viewport) => ({ resolved, viewport })));

const runTask = (run: ICaptureRun, task: ICaptureTask): Promise<void> =>
  task.resolved.target.flow ? runFlowTask(run, task) : capturePageTask(run, task);

const sortResults = (run: ICaptureRun, order: Map<string, number>): void => {
  const position = (id: string) => order.get(id) ?? Number.MAX_SAFE_INTEGER;
  run.pages.sort((a, b) => position(a.pageId) - position(b.pageId) || a.viewport.name.localeCompare(b.viewport.name));
  run.flows.sort((a, b) => a.name.localeCompare(b.name) || a.viewport.name.localeCompare(b.viewport.name));
};

export const createCapturer = (): ICapturer => {
  let browser: Promise<Browser> | null = null;
  const servers = new StaticServerRegistry();

  const capture = async (targets: ITarget[], options: ICaptureOptions): Promise<ICaptureResult> => {
    browser ??= launchBrowser();
    const errors: ICaptureResult['errors'] = [];
    const resolved = await resolveAllTargets(targets, options, servers, { errors });
    const activeBrowser = await browser;
    const { sessions, failures } = await resolveProfiles(activeBrowser, resolved, options);
    const runnable = resolved.filter((target) => {
      const failure = target.profile ? failures.get(target.profile) : undefined;
      if (failure) errors.push({ ...failure, target: target.target.id });
      return !failure;
    });
    const run: ICaptureRun = {
      browser: activeBrowser,
      options,
      sessions,
      cache: options.cacheDir ? createSnapshotCache(options.cacheDir) : null,
      pages: [],
      flows: [],
      errors,
    };
    await runPool(tasksFor(runnable, options), options.concurrency ?? DEFAULT_CONCURRENCY, (task) => runTask(run, task));
    sortResults(run, new Map(targets.map((target, index) => [target.id, index])));
    return { pages: run.pages, flows: run.flows, errors: run.errors };
  };

  const close = async (): Promise<void> => {
    const opened = browser;
    browser = null;
    if (opened) await (await opened).close().catch(() => undefined);
    await servers.closeAll();
  };

  return { capture, close };
};
