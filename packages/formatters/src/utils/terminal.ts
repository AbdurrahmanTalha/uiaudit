import type { ILintResult, TSeverity } from '@uiaudit/core';
import {
  CAPTURE_FAILED_TEXT,
  TERMINAL_CLEAN_TEXT,
  TERMINAL_FAIL_MARK,
  TERMINAL_NOTICE_MARK,
  TERMINAL_PASS_MARK,
  TERMINAL_SEPARATOR,
} from '../constants/index';
import type { TColors, TPainter } from '../types/index';
import { countSeverities, hasCaptureFailures, issueCountText, runFacts } from './summary';

export const severityPainter = (colors: TColors, severity: TSeverity): TPainter =>
  ({ error: colors.red, warning: colors.yellow, info: colors.blue })[severity];

export const noticeLines = (result: ILintResult, colors: TColors): string[] =>
  result.notices.length === 0
    ? []
    : [...result.notices.map((notice) => colors.cyan(`${TERMINAL_NOTICE_MARK} ${notice}`)), ''];

export const summaryLine = (result: ILintResult, colors: TColors): string => {
  const facts = runFacts(result);

  if (result.issues.length === 0 && hasCaptureFailures(result)) {
    return colors.red(colors.bold([`${TERMINAL_FAIL_MARK} ${CAPTURE_FAILED_TEXT}`, ...facts].join(TERMINAL_SEPARATOR)));
  }

  if (result.issues.length === 0) {
    return colors.green(
      colors.bold([`${TERMINAL_PASS_MARK} ${TERMINAL_CLEAN_TEXT}`, ...facts].join(TERMINAL_SEPARATOR)),
    );
  }

  const text = [`${TERMINAL_FAIL_MARK} ${issueCountText(result.issues)}`, ...facts].join(TERMINAL_SEPARATOR);
  const painter = countSeverities(result.issues).error > 0 ? colors.red : colors.yellow;

  return painter(colors.bold(text));
};
