import type { IPageSnapshot } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runActions } from '../actions/index';
import { gotoAndSettle, waitForSelectorIfAny } from '../browser/index';
import { snapshotPage } from '../snapshot/index';
import { landedOnLoginPage, reportLoginRedirect, runInTaskPage, snapshotOptionsFor, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { errorMessage } from '../utils/index';

const freshSnapshot = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<IPageSnapshot | null> => {
  const { target } = task.resolved;

  await waitForSelectorIfAny(page, target.waitFor, timeoutOf(run.options));

  const actions = await runActions(page, target.do ?? []);

  if (actions.error) {
    run.errors.push({ code: 'capture-failed', message: actions.error, target: target.id });
    run.options.logger?.error(`${target.id}: ${actions.error}`);

    return null;
  }

  return snapshotPage(page, snapshotOptionsFor(run, task, target.id));
};

const navigate = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<boolean> => {
  try {
    await gotoAndSettle(page, task.resolved.url, timeoutOf(run.options));

    return true;
  } catch (error) {
    const message = errorMessage(error);
    const target = task.resolved.target.id;

    run.errors.push({ code: 'navigation-failed', message, target });
    run.options.logger?.error(`${target}: ${message}`);

    return false;
  }
};

const captureOnPage = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<void> => {
  const { target, profile } = task.resolved;

  if (!(await navigate(run, task, page))) {
    return;
  }

  if (profile && landedOnLoginPage(run, page, profile)) {
    return reportLoginRedirect(run, profile, target.id);
  }

  const snapshot = await freshSnapshot(run, task, page);

  if (snapshot) {
    run.pages.push(snapshot);
  }
};

export const capturePageTask = (run: ICaptureRun, task: ICaptureTask): Promise<void> =>
  runInTaskPage(run, task, (page) => captureOnPage(run, task, page));
