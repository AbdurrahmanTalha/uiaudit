import type { Page } from 'playwright';
import { waitForQuiet } from '../browser/index';
import { FLOW_STEP_SEPARATOR, SETTLE_AFTER_ACTIONS_MS } from '../constants/index';
import type { IActionOptions, IStepActionsResult } from '../types/index';
import { errorMessage } from '../utils/index';
import { hideFillValue, redactFillValue } from './parse-action';
import { runAction } from './run-action';

export const runActions = async (
  page: Page,
  actions: string[],
  options: IActionOptions = {},
): Promise<IStepActionsResult> => {
  const completed: string[] = [];
  let triggerLabel: string | undefined;

  for (const raw of actions) {
    try {
      const result = await runAction(page, raw, options);

      completed.push(hideFillValue(result.action));
      triggerLabel = result.triggerLabel ?? triggerLabel;
    } catch (error) {
      return {
        actionTaken: [...completed, hideFillValue(raw)].join(FLOW_STEP_SEPARATOR),
        triggerLabel,
        error: `Action "${hideFillValue(raw)}" failed: ${redactFillValue(errorMessage(error), raw)}`,
      };
    }
  }

  if (actions.length > 0) {
    await waitForQuiet(page, SETTLE_AFTER_ACTIONS_MS);
  }

  return { actionTaken: completed.length > 0 ? completed.join(FLOW_STEP_SEPARATOR) : undefined, triggerLabel };
};
