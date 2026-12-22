import type { Page } from 'playwright';
import type { ICaptureRun, ICaptureTask, ISnapshotPageOptions } from '../types/index';
import { errorMessage, recordFailure } from '../utils/index';
import { openTaskPage } from './task-context';

export const snapshotOptionsFor = (run: ICaptureRun, task: ICaptureTask, pageId: string): ISnapshotPageOptions => ({
  pageId,
  viewport: task.viewport,
  extractors: run.options.extractors,
  context: run.options.context,
  outDir: run.options.outDir,
  states: run.options.states,
  a11y: run.options.a11y,
  screenshots: run.options.screenshots,
  profile: task.resolved.profile,
  file: task.resolved.file,
  log: run.options.log,
});

export const runInTaskPage = async (
  run: ICaptureRun,
  task: ICaptureTask,
  work: (page: Page) => Promise<void>,
): Promise<void> => {
  const { context, page } = await openTaskPage(run, task.viewport, task.resolved.profile);

  try {
    await work(page);
  } catch (error) {
    recordFailure(run, { code: 'capture-failed', message: errorMessage(error), target: task.resolved.target.id });
  } finally {
    await context.close().catch(() => undefined);
  }
};
