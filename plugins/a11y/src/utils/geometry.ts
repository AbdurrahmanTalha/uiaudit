import type { IBox } from '@uiaudit/core';

export const centerOf = (box: IBox): [number, number] => [box.x + box.w / 2, box.y + box.h / 2];

export const distanceToBox = ([x, y]: [number, number], box: IBox): number => {
  const dx = Math.max(box.x - x, 0, x - (box.x + box.w));
  const dy = Math.max(box.y - y, 0, y - (box.y + box.h));

  return Math.hypot(dx, dy);
};

export const centerDistance = (first: IBox, second: IBox): number => {
  const [x1, y1] = centerOf(first);
  const [x2, y2] = centerOf(second);

  return Math.hypot(x1 - x2, y1 - y2);
};
