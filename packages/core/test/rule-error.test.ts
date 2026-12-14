import { describe, expect, it } from 'vitest';
import type { IUiauditConfig } from '../src/index';
import { lint } from '../src/index';
import { makeNode, makePage, makePlugin, makeRule, reportEveryNodeRule } from './helpers/index';

const page = makePage('home', { nodes: [makeNode('home', 'a'), makeNode('home', 'b')] });

describe('rule error isolation', () => {
  it('turns a crashing visitor into core/rule-error and keeps running other rules', async () => {
    const crashing = makeRule('test/crash', () => ({
      node: () => {
        throw new Error('boom');
      },
    }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [crashing, reportEveryNodeRule('test/ok')] })],
      rules: { 'test/crash': 'warn', 'test/ok': 'warn' },
    };

    const { result, exitCode } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } });
    const errors = result.issues.filter((issue) => issue.ruleId === 'core/rule-error');

    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).toBe("Rule 'test/crash' crashed: boom");
    expect(result.issues.filter((issue) => issue.ruleId === 'test/ok')).toHaveLength(2);
    expect(exitCode).toBe(1);
  });

  it('isolates crashes in create, siteEnd and invalid selector keys', async () => {
    const inCreate = makeRule('test/create', () => {
      throw new Error('create failed');
    });

    const inSiteEnd = makeRule('test/site', () => ({
      siteEnd: () => {
        throw new Error('site failed');
      },
    }));

    const badKey = makeRule('test/key', () => ({ 'node[[': () => undefined }));

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [inCreate, inSiteEnd, badKey] })],
      rules: { 'test/create': 'warn', 'test/site': 'warn', 'test/key': 'warn' },
    };

    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [page] } });

    expect(result.issues.map((issue) => issue.message).sort()).toEqual([
      "Rule 'test/create' crashed: create failed",
      "Rule 'test/key' crashed: Unsupported visitor key 'node[['. Use forms like 'node[role=button]' or 'text[role=error|button]'.",
      "Rule 'test/site' crashed: site failed",
    ]);
  });
});
