import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PAGE_IDS } from '../constants/index';
import type { IBenchCase } from '../types/index';
import { renderPage } from './render-page';

export const writeCase = async (benchCase: IBenchCase, rootDirectory: string): Promise<string> => {
  const directory = join(rootDirectory, benchCase.id);

  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });

  for (const pageId of PAGE_IDS) {
    await writeFile(join(directory, `${pageId}.html`), renderPage(benchCase.site, benchCase.site.pages[pageId]));
  }

  await writeFile(
    join(directory, 'labels.json'),
    `${JSON.stringify({ faults: benchCase.faults, labels: benchCase.labels }, null, 2)}\n`,
  );

  return directory;
};
