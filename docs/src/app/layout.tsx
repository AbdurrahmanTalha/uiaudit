import './global.css';
import type { ReactNode } from 'react';
import { Provider } from '@/components/provider';
import { SITE_METADATA } from '@/constants';

export const metadata = SITE_METADATA;

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="en" suppressHydrationWarning>
    <body className="flex min-h-screen flex-col">
      <Provider>{children}</Provider>
    </body>
  </html>
);

export default RootLayout;
