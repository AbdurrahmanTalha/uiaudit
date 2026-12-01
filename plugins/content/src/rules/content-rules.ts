import type { IRuleDefinition } from '@uiaudit/core';
import { termVariants } from './term-variants/index.js';

export const contentRules: IRuleDefinition<any>[] = [termVariants];
