import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PAGE_IDS, RESULTS_DIRECTORY, RESULTS_JSON_FILE, RESULTS_MARKDOWN_FILE } from './constants/index';
import { createCase, writeCase } from './generator/index';
import { renderMarkdownReport } from './report/index';
import { lintCaseDirectory } from './runner/index';
import { matchIssues, scoreOutcomes } from './scoring/index';
import type { IBenchCase, IBenchOptions, IBenchReport, ICaseOutcome } from './types/index';
import { seededRandom } from './utils/index';

const faultCountFor = (index: number, options: IBenchOptions): number =>
  options.cleanEvery > 0 && index % options.cleanEvery === 0 ? 0 : options.faultsPerCase;

const caseId = (index: number): string => `case-${String(index + 1).padStart(3, '0')}`;

export const generateCases = (options: IBenchOptions): IBenchCase[] => {
  const random = seededRandom(options.seed);

  return Array.from({ length: options.cases }, (_, index) =>
    createCase(random, caseId(index), faultCountFor(index, options)),
  );
};

const runCase = async (benchCase: IBenchCase, rootDirectory: string): Promise<ICaseOutcome> => {
  const started = Date.now();
  const directory = await writeCase(benchCase, rootDirectory);
  const issues = await lintCaseDirectory(directory);

  return {
    caseId: benchCase.id,
    labels: benchCase.labels,
    issues,
    ...matchIssues(benchCase.labels, issues),
    durationMs: Date.now() - started,
  };
};

export const runBench = async (
  options: IBenchOptions,
  cwd: string,
  log: (line: string) => void,
): Promise<IBenchReport> => {
  const started = Date.now();
  const outcomes: ICaseOutcome[] = [];
  const rootDirectory = join(cwd, options.outDir);

  for (const benchCase of generateCases(options)) {
    const outcome = await runCase(benchCase, rootDirectory);

    log(
      `${outcome.caseId}: ${outcome.matchedLabels.length}/${outcome.labels.length} faults found, ${outcome.falsePositives.length} false positives (${outcome.durationMs}ms)`,
    );

    outcomes.push(outcome);
  }

  return scoreOutcomes(outcomes, {
    seed: options.seed,
    pagesPerCase: PAGE_IDS.length,
    durationMs: Date.now() - started,
  });
};

export const writeReport = async (report: IBenchReport, cwd: string): Promise<string> => {
  const directory = join(cwd, RESULTS_DIRECTORY);

  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, RESULTS_JSON_FILE), `${JSON.stringify(report, null, 2)}\n`);

  const markdown = renderMarkdownReport(report);

  await writeFile(join(directory, RESULTS_MARKDOWN_FILE), markdown);

  return markdown;
};
