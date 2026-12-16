import { CASE_NAME_MAX_LENGTH } from '../constants/index';
import type { IRuleTesterCase } from '../types/index';

const collapseWhitespace = (text: string): string => text.replace(/\s+/g, ' ').trim();

const truncate = (text: string): string =>
  text.length > CASE_NAME_MAX_LENGTH ? `${text.slice(0, CASE_NAME_MAX_LENGTH - 1)}…` : text;

const describeFixture = (testCase: IRuleTesterCase<unknown>): string => {
  if (testCase.html !== undefined) {
    return collapseWhitespace(testCase.html);
  }

  return `pages: ${Object.keys(testCase.pages ?? {}).join(', ')}`;
};

export const caseName = (testCase: IRuleTesterCase<unknown>, index: number): string =>
  `#${index + 1} ${testCase.name ?? truncate(describeFixture(testCase))}`;
