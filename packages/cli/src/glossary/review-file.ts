import { resolve } from 'node:path';
import { GLOSSARY_REVIEW_FILE } from '../constants/index';
import type { TGlossaryCluster, TGlossaryReview } from '../types/index';
import { CliUsageError, readJsonFile, writeJsonFile } from '../utils/index';
import { glossaryReviewSchema } from '../validators/index';

export const reviewFilePath = (cwd: string): string => resolve(cwd, GLOSSARY_REVIEW_FILE);

export const saveReview = async (cwd: string, clusters: TGlossaryCluster[]): Promise<string> => {
  const path = reviewFilePath(cwd);
  const review: TGlossaryReview = { createdAt: new Date().toISOString(), clusters };

  await writeJsonFile(path, review);

  return path;
};

export const loadReview = async (cwd: string): Promise<TGlossaryReview> => {
  const raw = await readJsonFile(reviewFilePath(cwd));

  if (raw === null) {
    throw new CliUsageError('No glossary review found. Run `uiaudit glossary review` first.');
  }

  const parsed = glossaryReviewSchema.safeParse(raw);

  if (!parsed.success) {
    throw new CliUsageError(`The glossary review file is invalid. Run \`uiaudit glossary review\` again.`);
  }

  return parsed.data;
};

export const findCluster = (review: TGlossaryReview, key: string): TGlossaryCluster => {
  const lowered = key.toLowerCase();
  const match = review.clusters.find((cluster) => cluster.id === key || cluster.canonical.toLowerCase() === lowered);

  if (!match) {
    const ids = review.clusters.map((cluster) => cluster.id).join(', ') || 'none';

    throw new CliUsageError(`No cluster '${key}' in the last review. Known clusters: ${ids}.`);
  }

  return match;
};
