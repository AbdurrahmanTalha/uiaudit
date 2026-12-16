import type { IAxeViolation } from '@uiaudit/core';

export interface IAxeRuleSpec {
  id: string;
  axeIds: string[];
  description: string;
  why: string;
  bad?: string;
  good?: string;
}

export interface IAxeRuleFactoryInput {
  spec: IAxeRuleSpec;
  matches: (violation: IAxeViolation) => boolean;
  showAxeId: boolean;
}
