import { resolve } from 'node:path';
import type { IPageSnapshot } from '@uiaudit/core';
import type { Page, Response } from 'playwright';
import { runActions } from '../actions/index';
import { gotoAndSettle, waitForSelectorIfAny } from '../browser/index';
import { cacheKeyFor, extractorSignatures, hashFileContents } from '../cache/index';
import { snapshotPage } from '../snapshot/index';
import { landedOnLoginPage, openTaskPage, reportLoginRedirect, snapshotFlags, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { errorMessage, hashText } from '../utils/index';

const sourceHashOf = async (
  run: ICaptureRun,
  task: ICaptureTask,
  response: Response | null,
  page: Page,
): Promise<string> => {
  if (task.resolved.file) {
    return hashFileContents(resolve(run.options.cwd, task.resolved.file));
  }

  const body = response ? await response.text().catch(() => null) : null;

  return hashText(body ?? (await page.content()), 40);
};

const cacheKeyOf = (run: ICaptureRun, task: ICaptureTask, sourceHash: string): string =>
  cacheKeyFor({
    targetId: task.resolved.target.id,
    url: task.resolved.target.url,
    sourceHash,
    viewport: task.viewport,
    extractors: extractorSignatures(run.options.extractors),
    profile: task.resolved.profile,
    actions: task.resolved.target.do ?? [],
    waitFor: task.resolved.target.waitFor,
    flags: snapshotFlags(run.options),
  });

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

const navigate = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<Response | null | undefined> => {
  try {
    return await gotoAndSettle(page, task.resolved.url, timeoutOf(run.options));
  } catch (error) {
    run.errors.push({ code: 'navigation-failed', message: errorMessage(error), target: task.resolved.target.id });

    return undefined;
  }
};

const captureOnPage = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<void> => {
  const { target, profile } = task.resolved;
  const response = await navigate(run, task, page);

  if (response === undefined) {
    return;
  }

  if (profile && landedOnLoginPage(run, page, profile)) {
    return reportLoginRedirect(run, profile, target.id);
  }

  const key = cacheKeyOf(run, task, await sourceHashOf(run, task, response, page));
  const cached = await run.cache?.read(profile, key);

  if (cached) {
    run.options.log?.(`Cache hit: ${target.id} @ ${task.viewport.name}`);
    run.pages.push(cached);

    return;
  }

  const snapshot = await freshSnapshot(run, task, page);

  if (!snapshot) {
    return;
  }

  await run.cache?.write(profile, key, snapshot);
  run.pages.push(snapshot);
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
