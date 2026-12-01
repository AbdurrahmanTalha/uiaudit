import { fileURLToPath } from 'node:url';
import { documentedPlugins, generateRuleDocs, writeRuleDocs } from './generator/index.js';

const docsDirectory = fileURLToPath(new URL('.', import.meta.url));

const main = async (): Promise<void> => {
  const docs = generateRuleDocs(documentedPlugins());
  const rulesDirectory = await writeRuleDocs(docs, docsDirectory);
  console.log(`Wrote ${docs.pages.length} rule pages to ${rulesDirectory}`);
};

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
