import type { ITextUnit } from '@uiaudit/core';
import { NEIGHBOUR_RADIUS } from '../constants/index';
import type { IRawTextUnit } from '../types/index';
import { hashText } from '../utils/index';

const neighboursOf = (units: IRawTextUnit[], position: number): string[] =>
  units
    .slice(Math.max(0, position - NEIGHBOUR_RADIUS), position + NEIGHBOUR_RADIUS + 1)
    .filter((unit) => unit !== units[position] && unit.role !== 'title')
    .map((unit) => unit.text);

const toTextUnit = (pageId: string, nodeIds: string[], units: IRawTextUnit[], position: number): ITextUnit => {
  const raw = units[position];
  const nodeId = nodeIds[raw.nodeIndex];

  const unit: ITextUnit = {
    id: hashText(`${nodeId}|${raw.role}|${raw.text}`),
    nodeId,
    pageId,
    role: raw.role,
    text: raw.text,
    neighbours: neighboursOf(units, position),
    locked: raw.locked,
  };

  if (raw.section) {
    unit.section = raw.section;
  }

  if (raw.destination) {
    unit.destination = raw.destination;
  }

  return unit;
};

export const buildTextUnits = (pageId: string, rawUnits: IRawTextUnit[], nodeIds: string[]): ITextUnit[] => {
  const seen = new Set<string>();

  return rawUnits
    .map((_, position) => toTextUnit(pageId, nodeIds, rawUnits, position))
    .filter((unit) => {
      if (seen.has(unit.id)) {
        return false;
      }

      seen.add(unit.id);

      return true;
    });
};
