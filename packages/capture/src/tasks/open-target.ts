import type { Page } from 'playwright';
import { assertOkResponse, gotoAndSettle } from '../browser/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { errorMessage } from '../utils/index';
import { landedOnLoginPage, reportLoginRedirect, timeoutOf } from './task-context';

export const openTarget = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<boolean> => {
  const { target, profile, url } = task.resolved;

  try {
    const response = await gotoAndSettle(page, url, timeoutOf(run.options));

    if (profile && landedOnLoginPage(run, page, profile)) {
      reportLoginRedirect(run, profile, target.id);

      return false;
    }

    assertOkResponse(response, run.options.allowHttpErrors);

    return true;
  } catch (error) {
    const message = errorMessage(error);

    run.errors.push({ code: 'navigation-failed', message, target: target.id });
    run.options.logger?.error(`${target.id}: ${message}`);

    return false;
  }
};
