import { describe, expect, it } from 'vitest';
import type { ILlmService } from '../src/index';
import { coreSourcesPlugin, parseRuleSetting, presetKey, resolveRules } from '../src/index';
import { makePlugin, optionsRule, reportEveryNodeRule } from './helpers/index';

const visual = makePlugin({
  name: 'visual',
  prefixes: ['color', 'spacing'],
  rules: [reportEveryNodeRule('color/a'), reportEveryNodeRule('color/b'), reportEveryNodeRule('spacing/c')],
  presets: {
    recommended: { rules: { 'color/a': 'error', 'spacing/c': 'warn' } },
    strict: { rules: { 'color/b': 'error' } },
  },
});
const testPlugin = makePlugin({
  name: 'test',
  rules: [optionsRule],
  presets: { recommended: { rules: { 'test/with-options': 'info' } } },
});
const fakeLlm = { provider: 'fake', model: 'x' } as unknown as ILlmService;
const aiPlugin = makePlugin({
  name: 'ai',
  rules: [reportEveryNodeRule('ai/review', { ai: true })],
  presets: { recommended: { rules: { 'ai/review': 'error' } } },
  llm: fakeLlm,
});

const levels = (set: ReturnType<typeof resolveRules>): Record<string, string> =>
  Object.fromEntries(set.rules.map((rule) => [rule.rule.meta.id, rule.variants[0]?.level ?? '']));

describe('rule settings', () => {
  it('parses severity aliases and options', () => {
    expect(parseRuleSetting('warn')).toEqual({ level: 'warning' });
    expect(parseRuleSetting(['error', { max: 2 }])).toEqual({ level: 'error', options: { max: 2 } });
    expect(presetKey('visual', 'recommended')).toBe('visual/recommended');
  });
});

describe('resolveRules', () => {
  it('applies presets then rules, with warn alias', () => {
    const set = resolveRules({ extends: ['visual/recommended'], rules: { 'color/b': 'warn', 'color/a': 'off' } }, [
      visual,
    ]);
    expect(levels(set)).toEqual({ 'color/b': 'warning', 'spacing/c': 'warning' });
  });

  it('enables every recommended preset in zero-config mode, without AI rules', () => {
    const set = resolveRules({}, [visual, testPlugin, aiPlugin, coreSourcesPlugin]);
    expect(levels(set)).toMatchObject({ 'color/a': 'error', 'spacing/c': 'warning', 'test/with-options': 'info' });
    expect(levels(set)['ai/review']).toBeUndefined();
    expect(levels(set)['core/rule-error']).toBe('error');
  });

  it('validates options and applies defaults', () => {
    const set = resolveRules({ rules: { 'test/with-options': 'warn' } }, [testPlugin]);
    expect(set.rules[0]?.variants[0]?.options).toEqual({ max: 3 });
    expect(() => resolveRules({ rules: { 'test/with-options': ['warn', { max: 'x' }] } }, [testPlugin])).toThrow(
      /Invalid options for rule 'test\/with-options'.*max/,
    );
  });

  it('rejects wrong api versions with a clear message', () => {
    expect(() => resolveRules({}, [makePlugin({ name: 'old', apiVersion: 2 })])).toThrow(
      /built for uiaudit plugin API v2.*supports v1/,
    );
  });

  it('rejects prefix conflicts and unowned rule prefixes', () => {
    expect(() => resolveRules({}, [visual, makePlugin({ name: 'other', prefixes: ['color'] })])).toThrow(
      /both claim the rule prefix 'color'/,
    );
    expect(() => resolveRules({}, [makePlugin({ name: 'p', rules: [reportEveryNodeRule('q/x')] })])).toThrow(
      /prefix the plugin owns/,
    );
  });

  it('rejects unknown rules and presets', () => {
    expect(() => resolveRules({ rules: { 'color/zzz': 'error' } }, [visual])).toThrow(/Unknown rule 'color\/zzz'/);
    expect(() => resolveRules({ extends: ['visual/nope'] }, [visual])).toThrow(/no preset named 'nope'/);
    expect(() => resolveRules({ extends: ['ghost/recommended'] }, [visual])).toThrow(/not loaded/);
  });

  it('honours onlyRules and onlyPlugins', () => {
    const only = resolveRules({ extends: ['visual/recommended'] }, [visual, testPlugin], { onlyRules: ['color/b'] });
    expect(levels(only)).toEqual({ 'color/b': 'warning' });
    const plugins = resolveRules({ extends: ['visual/recommended', 'test/recommended'] }, [visual, testPlugin], {
      onlyPlugins: ['test'],
    });
    expect(Object.keys(levels(plugins))).toEqual(['test/with-options']);
  });

  it('runs AI rules only when AI is enabled and an LLM exists', () => {
    const config = { extends: ['ai/recommended'] };
    expect(levels(resolveRules(config, [aiPlugin], { ai: true }))['ai/review']).toBe('error');
    const disabled = resolveRules(config, [aiPlugin], { ai: false });
    expect(disabled.rules).toHaveLength(0);
    expect(disabled.notices[0]).toMatch(/AI rule/);
    const noLlm = makePlugin({ name: 'ai', rules: aiPlugin.rules ?? [], presets: aiPlugin.presets ?? {} });
    expect(resolveRules(config, [noLlm], { ai: true }).notices.join(' ')).toMatch(/no loaded plugin provides an LLM/);
  });

  it('creates override variants per page glob', () => {
    const set = resolveRules(
      { rules: { 'color/a': 'warn' }, overrides: [{ pages: ['legal/*'], rules: { 'color/a': 'off' } }] },
      [visual],
    );
    expect(set.rules[0]?.variants.map((variant) => [variant.level, variant.pages])).toEqual([
      ['warning', null],
      ['off', ['legal/*']],
    ]);
  });
});
