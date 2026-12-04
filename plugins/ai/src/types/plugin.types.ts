import type { z } from 'zod';
import type { TProductContext } from '@uiaudit/core';
import type { aiPluginOptionsSchema } from '../validators/index.js';
import type { TFetch } from './provider.types.js';

export type TAiPluginOptionsInput = z.input<typeof aiPluginOptionsSchema>;
export type TAiPluginSettings = z.infer<typeof aiPluginOptionsSchema>;

export interface IAiPluginOptions extends TAiPluginOptionsInput {
  fetch?: TFetch;
  context?: TProductContext | null;
}
