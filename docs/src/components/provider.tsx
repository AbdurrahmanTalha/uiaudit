'use client';

import { RootProvider } from 'fumadocs-ui/provider/next';
import type { PropsWithChildren } from 'react';
import { StaticSearchDialog as SearchDialog } from './search';

export const Provider = ({ children }: PropsWithChildren) => (
  // biome-ignore lint/style/useNamingConvention: Fumadocs names this option
  <RootProvider search={{ SearchDialog }}>{children}</RootProvider>
);
