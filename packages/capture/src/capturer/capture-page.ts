import type { IPageSnapshot } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runActions } from '../actions/index';
import { gotoAndSettle, waitForSelectorIfAny } from '../browser/index';
import { snapshotPage } from '../snapshot/index';
import { landedOnLoginPage, openTaskPage, reportLoginRedirect, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { errorMessage } from '../utils/index';

const freshSnapshot = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<IPageSnapshot | null> => {
  const { target } = task.resolved;

  await waitForSelectorIfAny(page, target.waitFor, timeoutOf(run.options));

  const actions = await runActions(page, target.do ?? []);

  if (actions.error) {
    run.errors.push({ code: 'capture-failed', message: actions.error, target: target.id });

    return null;
  }

  return snapshotPage(page, {
    pageId: target.id,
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
};

const navigate = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<boolean> => {
  try {
    await gotoAndSettle(page, task.resolved.url, timeoutOf(run.options));

    return true;
  } catch (error) {
    run.errors.push({ code: 'navigation-failed', message: errorMessage(error), target: task.resolved.target.id });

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

export const capturePageTask = async (run: ICaptureRun, task: ICaptureTask): Promise<void> => {
  const { context, page } = await openTaskPage(run, task.viewport, task.resolved.profile);

  try {
    await captureOnPage(run, task, page);
  } catch (error) {
    run.errors.push({ code: 'capture-failed', message: errorMessage(error), target: task.resolved.target.id });
  } finally {
    await context.close().catch(() => undefined);
  }
};
