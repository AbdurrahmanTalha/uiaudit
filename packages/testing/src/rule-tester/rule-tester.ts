import type { IRuleDefinition } from '@uiaudit/core';
import { afterAll, describe, it } from 'vitest';
import { INVALID_GROUP_NAME, VALID_GROUP_NAME } from '../constants/index';
import { releaseHarness, retainHarness } from '../fixtures/index';
import type {
  IRuleTester,
  IRuleTesterCase,
  IRuleTesterCases,
  IRuleTesterInvalidCase,
  IRuleTesterOptions,
} from '../types/index';
import { assertIssuesMatch, assertNoIssues } from './assert-issues';
import { caseName } from './case-name';
import { runRuleCase } from './run-rule-case';

export class RuleTester implements IRuleTester {
  constructor(private readonly options: IRuleTesterOptions = {}) {}

  run<O>(rule: IRuleDefinition<O>, cases: IRuleTesterCases<O>): void {
    retainHarness();

    describe(rule.meta.id, () => {
      afterAll(releaseHarness);

      describe(VALID_GROUP_NAME, () => {
        for (const [index, testCase] of cases.valid.entries()) {
          this.registerValidCase(rule, testCase, index);
        }
      });

      describe(INVALID_GROUP_NAME, () => {
        for (const [index, testCase] of cases.invalid.entries()) {
          this.registerInvalidCase(rule, testCase, index);
        }
      });
    });
  }

  private registerValidCase<O>(rule: IRuleDefinition<O>, testCase: IRuleTesterCase<O>, index: number): void {
    it(caseName(testCase, index), async () => {
      assertNoIssues(await runRuleCase({ rule, testCase, tester: this.options }));
    });
  }

  private registerInvalidCase<O>(rule: IRuleDefinition<O>, testCase: IRuleTesterInvalidCase<O>, index: number): void {
    it(caseName(testCase, index), async () => {
      assertIssuesMatch(testCase.issues, await runRuleCase({ rule, testCase, tester: this.options }), rule.meta.id);
    });
  }
}
