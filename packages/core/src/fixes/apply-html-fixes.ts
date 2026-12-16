import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { IFixPatch, IHtmlFixResult, IIssue } from '../types/index';
import { applyPatch } from './html-patches';

const patchesByFile = (issues: readonly IIssue[], cwd: string): Map<string, IFixPatch[]> => {
  const grouped = new Map<string, Map<string, IFixPatch>>();

  for (const issue of issues) {
    const patch = issue.fix?.kind === 'html' ? issue.fix.patch : undefined;
    const file = issue.location.file;

    if (!patch || !file) {
      continue;
    }

    const path = resolve(cwd, file);
    const patches = grouped.get(path) ?? new Map<string, IFixPatch>();

    patches.set(JSON.stringify(patch), patch);
    grouped.set(path, patches);
  }

  return new Map([...grouped].map(([path, patches]) => [path, [...patches.values()]]));
};

const unreadableFile = (file: string, patches: IFixPatch[]): IHtmlFixResult => ({
  file,
  applied: 0,
  skipped: patches.length,
  skippedReasons: [`could not read ${file}`],
});

const fixFile = async (file: string, patches: IFixPatch[], write: boolean): Promise<IHtmlFixResult> => {
  const result: IHtmlFixResult = { file, applied: 0, skipped: 0, skippedReasons: [] };
  let html = await readFile(file, 'utf8').catch(() => null);

  if (html === null) {
    return unreadableFile(file, patches);
  }

  for (const patch of patches) {
    const outcome = applyPatch(html, patch);

    if (outcome.error) {
      result.skipped++;
      result.skippedReasons.push(`${patch.op} ${patch.selector}: ${outcome.error}`);
      continue;
    }

    html = outcome.html;
    result.applied++;
  }

  if (write && result.applied > 0) {
    await writeFile(file, html);
  }

  return result;
};

export const applyHtmlFixes = async (
  issues: readonly IIssue[],
  cwd: string,
  dryRun = false,
): Promise<IHtmlFixResult[]> => {
  const results: IHtmlFixResult[] = [];

  for (const [file, patches] of patchesByFile(issues, cwd)) {
    results.push(await fixFile(file, patches, !dryRun));
  }

  return results;
};
