import type { IBox, IIssue } from '@uiaudit/core';

export interface INumberedIssue {
  number: number;
  issue: IIssue;
}

export interface IMarker {
  box: IBox;
  issues: INumberedIssue[];
}

export interface IPlacedMarker extends IMarker {
  pins: IBox;
}
