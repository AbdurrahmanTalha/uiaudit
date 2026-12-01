import { API_VERSION } from '@uiaudit/core';
import { describe, expect, it } from 'vitest';
import { formattersPlugin } from '@uiaudit/formatters';

describe('formattersPlugin', () => {
  it('registers every built-in formatter', () => {
    expect(formattersPlugin.name).toBe('formatters');
    expect(formattersPlugin.prefixes).toEqual(['fmt']);
    expect(formattersPlugin.apiVersion).toBe(API_VERSION);
    expect(formattersPlugin.formatters?.map((formatter) => formatter.id)).toEqual([
      'stylish',
      'json',
      'sarif',
      'markdown',
      'html',
      'csv',
      'github',
      'junit',
    ]);
  });
});
