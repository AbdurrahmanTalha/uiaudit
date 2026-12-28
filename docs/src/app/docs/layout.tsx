import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions, source } from '@/lib';

const Layout = ({ children }: LayoutProps<'/docs'>) => (
  <DocsLayout tree={source.getPageTree()} {...baseOptions()}>
    {children}
  </DocsLayout>
);

export default Layout;
