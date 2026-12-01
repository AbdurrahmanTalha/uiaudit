import type { IIssue, IIssueSink } from '../types/index.js';

export const createIssueSink = (): IIssueSink => {
  const collected: IIssue[] = [];
  return {
    add: (issue) => {
      collected.push(issue);
    },
    issues: () => collected,
  };
};
