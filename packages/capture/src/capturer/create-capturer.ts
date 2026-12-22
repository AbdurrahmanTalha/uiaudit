import type { ICaptureOptions, ICaptureResult, ICapturer, ITarget } from '@uiaudit/core';
import type { Browser } from 'playwright';
import { launchBrowser } from '../browser/index';
import { DEFAULT_CONCURRENCY } from '../constants/index';
import { runFlowTask } from '../flows/index';
import { StaticServerRegistry } from '../server/index';
import type { ICaptureRun, ICaptureTask, IResolvedTarget } from '../types/index';
import { errorMessage, runPool } from '../utils/index';
import { capturePageTask } from './capture-page';
import { resolveProfiles } from './resolve-profiles';
import { resolveTarget } from './resolve-targets';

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
      const message = errorMessage(error);

      run.errors.push({ code: 'navigation-failed', message, target: target.id });
      options.logger?.error(`${target.id}: ${message}`);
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
    options.logger?.info('Starting browser');
    browser ??= launchBrowser();

    const activeBrowser = await browser;
    const errors: ICaptureResult['errors'] = [];
    const resolved = await resolveAllTargets(targets, options, servers, { errors });
    const { sessions, failures } = await resolveProfiles(activeBrowser, resolved, options);

    const runnable = resolved.filter((target) => {
      const failure = target.profile ? failures.get(target.profile) : undefined;

      if (failure) {
        errors.push({ ...failure, target: target.target.id });
      }

      return !failure;
    });

    const run: ICaptureRun = {
      browser: activeBrowser,
      options,
      sessions,
      pages: [],
      flows: [],
      errors,
    };

    const tasks = tasksFor(runnable, options);

    await runPool(tasks, options.concurrency ?? DEFAULT_CONCURRENCY, (task, index) => {
      options.logger?.info(
        `[${index + 1}/${tasks.length}] Capturing ${task.resolved.target.id} (${task.viewport.name})`,
      );

      return runTask(run, task);
    });

    sortResults(run, new Map(targets.map((target, index) => [target.id, index])));

    return { pages: run.pages, flows: run.flows, errors: run.errors };
  };

  const close = async (): Promise<void> => {
    const opened = browser;

    browser = null;

    await opened?.then((active) => active.close()).catch(() => undefined);

    await servers.closeAll();
  };

  return { capture, close };
};
