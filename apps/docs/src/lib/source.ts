import { loader } from 'fumadocs-core/source';
import { defineDocs } from 'fumadocs-mdx/macro';
import { DOCS_BASE_URL } from '@/constants';

const docs = defineDocs({ dir: 'content/docs' });

export const source = loader(docs.toFumadocsSource(), { baseUrl: DOCS_BASE_URL });
