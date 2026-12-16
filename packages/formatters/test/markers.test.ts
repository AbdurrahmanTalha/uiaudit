import type { IBox, IIssue } from '@uiaudit/core';
import { describe, expect, it } from 'vitest';
import { placeMarkers } from '../src/utils/index';
import { createLintResult } from './fixtures/index';

const issueAt = (...boxes: IBox[]): IIssue => {
  const [issue] = createLintResult().issues;

  return { ...issue, location: { ...issue.location, boxes } };
};

const numbersOf = (issues: IIssue[]): number[][] =>
  placeMarkers(issues).map((marker) => marker.issues.map((entry) => entry.number));

describe('placeMarkers', () => {
  it('merges issues on nearly the same box', () => {
    const box = { x: 200, y: 100, w: 80, h: 20 };

    expect(numbersOf([issueAt(box), issueAt({ ...box, y: 102 }), issueAt({ ...box, w: 300 })])).toEqual([[1, 2], [3]]);
  });

  it('puts pins beside the box, or inside it at the page edge', () => {
    const [edge, inset] = placeMarkers([
      issueAt({ x: 0, y: 0, w: 500, h: 40 }),
      issueAt({ x: 200, y: 100, w: 80, h: 20 }),
    ]);

    expect(edge?.pins.x).toBe(0);
    expect((inset?.pins.x ?? 0) + (inset?.pins.w ?? 0)).toBe(200);
  });

  it('moves pins down so different boxes sharing a corner do not collide', () => {
    const [first, second] = placeMarkers([
      issueAt({ x: 200, y: 100, w: 500, h: 400 }),
      issueAt({ x: 200, y: 100, w: 80, h: 20 }),
    ]);

    expect(second?.pins.y).toBeGreaterThanOrEqual((first?.pins.y ?? 0) + (first?.pins.h ?? 0));
  });
});
