import type { createColors } from 'picocolors';

export type TColors = ReturnType<typeof createColors>;

export type TPainter = (text: string) => string;

export interface IIssueRow {
  label: string;
  values: string[];
  dim?: boolean;
}
