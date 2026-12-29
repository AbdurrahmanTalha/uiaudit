import type { IPageSnapshot } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runActions } from '../actions/index';
import { waitForSelectorIfAny } from '../browser/index';
import { snapshotPage } from '../snapshot/index';
import { openTarget, runInTaskPage, snapshotOptionsFor, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';

const freshSnapshot = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<IPageSnapshot | null> => {
  const { target } = task.resolved;

  await waitForSelectorIfAny(page, target.waitFor, timeoutOf(run.options));

  const actions = await runActions(page, target.do ?? [], { allowHttpErrors: run.options.allowHttpErrors });

  if (actions.error) {
    run.errors.push({ code: 'capture-failed', message: actions.error, target: target.id });
    run.options.logger?.error(`${target.id}: ${actions.error}`);

    return null;
  }

  return snapshotPage(page, snapshotOptionsFor(run, task, target.id));
};

const captureOnPage = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<void> => {
  if (!(await openTarget(run, task, page))) {
    return;
  }

  const snapshot = await freshSnapshot(run, task, page);

  if (snapshot) {
    run.pages.push(snapshot);
  }
};

export const capturePageTask = (run: ICaptureRun, task: ICaptureTask): Promise<void> =>
  runInTaskPage(run, task, (page) => captureOnPage(run, task, page));
