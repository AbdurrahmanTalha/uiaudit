import type { IBox, IIssue } from '@uiaudit/core';
import { MARKER_PIN_HEIGHT, MARKER_PIN_WIDTH, MARKER_SAME_BOX_TOLERANCE } from '../constants/index';
import type { IMarker, INumberedIssue, IPlacedMarker } from '../types/index';

const isClose = (a: number, b: number): boolean => Math.abs(a - b) <= MARKER_SAME_BOX_TOLERANCE;

const isSameBox = (a: IBox, b: IBox): boolean =>
  isClose(a.x, b.x) && isClose(a.y, b.y) && isClose(a.x + a.w, b.x + b.w) && isClose(a.y + a.h, b.y + b.h);

const overlaps = (a: IBox, b: IBox): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const addToMarkers = (markers: IMarker[], box: IBox, entry: INumberedIssue): void => {
  const marker = markers.find((candidate) => isSameBox(candidate.box, box));

  if (!marker) {
    markers.push({ box, issues: [entry] });
  } else if (!marker.issues.some((existing) => existing.number === entry.number)) {
    marker.issues.push(entry);
  }
};

const mergeMarkers = (issues: IIssue[]): IMarker[] => {
  const markers: IMarker[] = [];

  issues.forEach((issue, index) => {
    for (const box of issue.location.boxes) {
      addToMarkers(markers, box, { number: index + 1, issue });
    }
  });

  return markers;
};

const preferredPins = ({ box, issues }: IMarker): IBox => {
  const width = issues.length * MARKER_PIN_WIDTH;
  const left = box.x >= width ? box.x - width : box.x;

  return { x: left, y: box.y, w: width, h: MARKER_PIN_HEIGHT };
};

const avoidPlaced = (pins: IBox, placed: IPlacedMarker[]): IBox => {
  const blocker = placed.find((marker) => overlaps(marker.pins, pins));

  return blocker ? avoidPlaced({ ...pins, y: blocker.pins.y + blocker.pins.h }, placed) : pins;
};

export const placeMarkers = (issues: IIssue[]): IPlacedMarker[] => {
  const placed: IPlacedMarker[] = [];
  const ordered = mergeMarkers(issues).sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);

  for (const marker of ordered) {
    placed.push({ ...marker, pins: avoidPlaced(preferredPins(marker), placed) });
  }

  return placed;
};
