import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { IAxeResults, IPageSnapshot, TProductContext } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runAxe } from '../a11y/index';
import { disableAnimations, ensureViewport, installInPageHelpers, waitForPageFonts } from '../browser/index';
import {
  ATTRIBUTE_WHITELIST,
  IMPLICIT_ROLES,
  INTERACTIVE_ROLES,
  MAX_NODE_TEXT_LENGTH,
  SCREENSHOT_DIR,
  SKIPPED_TAGS,
} from '../constants/index';
import { extractDom } from '../extract/index';
import { captureInteractionStates } from '../states/index';
import type { IInPageInput, ISnapshotPageOptions } from '../types/index';
import { errorMessage, fileSafeName, hashText } from '../utils/index';
import { buildDirectives, buildNodes, computeNodeIds } from './build-nodes';
import { buildTextUnits } from './build-text-units';
import { runExtractors } from './run-extractors';

const lockedRulesOf = (context: TProductContext | null | undefined) => ({
  lockedSelectors: (context?.locked ?? []).flatMap((rule) => ('selector' in rule ? [rule.selector] : [])),
  lockedPatterns: (context?.locked ?? []).flatMap((rule) => ('pattern' in rule ? [rule.pattern] : [])),
});

const inPageInputFor = (options: ISnapshotPageOptions): IInPageInput => ({
  skippedTags: SKIPPED_TAGS,
  attributeWhitelist: ATTRIBUTE_WHITELIST,
  interactiveRoles: INTERACTIVE_ROLES,
  implicitRoles: IMPLICIT_ROLES,
  maxTextLength: MAX_NODE_TEXT_LENGTH,
  ...lockedRulesOf(options.context),
});

const screenshotFileName = (options: ISnapshotPageOptions): string => {
  const base =
    options.screenshotName ?? [options.pageId, options.viewport.name, options.profile].filter(Boolean).join('-');

  return `${fileSafeName(base)}.png`;
};

const takeScreenshot = async (page: Page, options: ISnapshotPageOptions): Promise<string> => {
  if (options.screenshots === false || !options.outDir) {
    return '';
  }

  const directory = join(options.outDir, SCREENSHOT_DIR);

  await mkdir(directory, { recursive: true });

  const path = join(directory, screenshotFileName(options));

  await page.screenshot({ path, fullPage: true, animations: 'disabled' });

  return path;
};

const auditAccessibility = async (page: Page, options: ISnapshotPageOptions): Promise<IAxeResults | null> => {
  if (options.a11y === false) {
    return null;
  }

  try {
    return await runAxe(page);
  } catch (error) {
    options.logger?.warn(`axe failed on ${options.pageId}: ${errorMessage(error)}`);

    return null;
  }
};

export const snapshotPage = async (page: Page, options: ISnapshotPageOptions): Promise<IPageSnapshot> => {
  await ensureViewport(page, options.viewport);
  await installInPageHelpers(page);
  await waitForPageFonts(page);

  const html = await page.content();

  await disableAnimations(page);

  const raw = await page.evaluate(extractDom, inPageInputFor(options));
  const nodeIds = computeNodeIds(options.pageId, raw.nodes);
  const suppressions = buildDirectives(options.pageId, raw.directives, nodeIds);
  const nodes = buildNodes(options.pageId, raw.nodes, nodeIds, suppressions);
  const text = buildTextUnits(options.pageId, raw.text, nodeIds);

  const screenshot = await takeScreenshot(page, options);

  if (options.states !== false) {
    await captureInteractionStates(page, nodes);
  }

  const a11y = await auditAccessibility(page, options);

  const snapshot: Omit<IPageSnapshot, 'ext'> = {
    pageId: options.pageId,
    url: page.url(),
    title: raw.title,
    viewport: options.viewport,
    screenshot,
    html,
    htmlHash: hashText(html),
    nodes,
    text,
    a11y,
    suppressions,
    profile: options.profile ?? null,
  };

  if (options.file) {
    snapshot.file = options.file;
  }

  const ext = await runExtractors(page, options.extractors ?? [], snapshot, options.logger);

  return { ...snapshot, ext };
};
