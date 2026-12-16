import type { INodeStyles, IUINode, TInteractionState } from '@uiaudit/core';
import type { Page } from 'playwright';
import { MAX_STATE_NODES, STATE_ACTION_TIMEOUT_MS } from '../constants/index';
import { blurActiveElement, readStylesBySelector } from '../extract/index';
import type { TStateTrigger } from '../types/index';
import { diffStyles } from './style-diff';

const focusTrigger: TStateTrigger = (locator) => locator.focus({ timeout: STATE_ACTION_TIMEOUT_MS });
const hoverTrigger: TStateTrigger = (locator) => locator.hover({ timeout: STATE_ACTION_TIMEOUT_MS });

const resetInteraction = async (page: Page): Promise<void> => {
  await page.mouse.move(0, 0).catch(() => undefined);
  await page.evaluate(blurActiveElement).catch(() => undefined);
};

const stylesAfter = async (page: Page, node: IUINode, trigger: TStateTrigger): Promise<INodeStyles | null> => {
  try {
    await trigger(page.locator(node.selector).first());

    return await page.evaluate(readStylesBySelector, node.selector);
  } catch {
    return null;
  } finally {
    await resetInteraction(page);
  }
};

const captureNodeStates = async (page: Page, node: IUINode): Promise<IUINode['states']> => {
  const states: Partial<Record<TInteractionState, Partial<INodeStyles>>> = {};
  const focused = await stylesAfter(page, node, focusTrigger);

  if (focused) {
    states.focus = diffStyles(node.styles, focused);
  }

  const hovered = await stylesAfter(page, node, hoverTrigger);

  if (hovered) {
    states.hover = diffStyles(node.styles, hovered);
  }

  return Object.keys(states).length > 0 ? states : undefined;
};

const isDisabled = (node: IUINode): boolean => 'disabled' in node.attrs || node.attrs['aria-disabled'] === 'true';

export const captureInteractionStates = async (page: Page, nodes: IUINode[]): Promise<void> => {
  const candidates = nodes.filter((node) => node.interactive && !isDisabled(node)).slice(0, MAX_STATE_NODES);

  for (const node of candidates) {
    const states = await captureNodeStates(page, node);

    if (states) {
      node.states = states;
    }
  }
};
