import type { Page } from 'playwright';
import { waitForQuiet } from '../browser/index.js';
import { ACTION_TIMEOUT_MS, FLOW_STEP_SEPARATOR, SETTLE_AFTER_ACTIONS_MS } from '../constants/index.js';
import type { IStepActionsResult } from '../types/index.js';
import { errorMessage } from '../utils/index.js';
import { runAction } from './run-action.js';

export const runActions = async (page: Page, actions: string[], timeout = ACTION_TIMEOUT_MS): Promise<IStepActionsResult> => {
  const completed: string[] = [];
  let triggerLabel: string | undefined;
  for (const raw of actions) {
    try {
      const result = await runAction(page, raw, timeout);
      completed.push(result.action);
      triggerLabel = result.triggerLabel ?? triggerLabel;
    } catch (error) {
      return {
        actionTaken: [...completed, raw].join(FLOW_STEP_SEPARATOR),
        triggerLabel,
        error: `Action "${raw}" failed: ${errorMessage(error)}`,
      };
    }
  }
  if (actions.length > 0) await waitForQuiet(page, SETTLE_AFTER_ACTIONS_MS);
  return { actionTaken: completed.length > 0 ? completed.join(FLOW_STEP_SEPARATOR) : undefined, triggerLabel };
};
