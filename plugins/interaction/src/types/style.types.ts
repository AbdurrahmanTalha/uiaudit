import type { INodeStyles } from '@uiaudit/core';

export type TStyleKey = keyof INodeStyles;

export type TStyleChanges = Partial<INodeStyles>;
