import { productContextSchema } from '@uiaudit/core';
import { collectEvidence } from '@uiaudit/plugin-content';
import { describe, expect, it } from 'vitest';
import { EMPTY_SITE_INDEX } from './fixtures/index';

describe('glossary evidence', () => {
  it('ignores a short form that only matches a built-in object property', () => {
    const context = productContextSchema.parse({ glossary: [{ term: 'Builder', short: 'constructor' }] });

    expect(collectEvidence(EMPTY_SITE_INDEX, context)).toEqual([]);
  });
});
