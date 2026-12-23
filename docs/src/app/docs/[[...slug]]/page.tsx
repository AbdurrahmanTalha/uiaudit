import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import defaultMdxComponents, { createRelativeLink } from 'fumadocs-ui/mdx';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { source } from '@/lib/source';

const findPage = async (params: PageProps<'/docs/[[...slug]]'>['params']) => {
  const { slug } = await params;

  return source.getPage(slug) ?? notFound();
};

const Page = async ({ params }: PageProps<'/docs/[[...slug]]'>) => {
  const page = await findPage(params);
  const { body: Content, toc } = await page.data.load();

  return (
    <DocsPage toc={toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <Content components={{ ...defaultMdxComponents, a: createRelativeLink(source, page) }} />
      </DocsBody>
    </DocsPage>
  );
};

export const generateStaticParams = () => source.generateParams();

export const generateMetadata = async ({ params }: PageProps<'/docs/[[...slug]]'>): Promise<Metadata> => {
  const { title, description } = (await findPage(params)).data;

  return { title, description };
};

export default Page;
