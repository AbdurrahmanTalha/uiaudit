import type { createColors } from 'picocolors';

export type TColors = ReturnType<typeof createColors>;

export type TPainter = (text: string) => string;
