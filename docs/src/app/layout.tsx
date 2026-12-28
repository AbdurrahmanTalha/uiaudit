import './global.css';
import { Provider } from '@/components';
import { SITE_METADATA } from '@/constants';

export const metadata = SITE_METADATA;

const RootLayout = ({ children }: LayoutProps<'/'>) => (
  <html lang="en" suppressHydrationWarning>
    <body className="flex min-h-screen flex-col">
      <Provider>{children}</Provider>
    </body>
  </html>
);

export default RootLayout;
