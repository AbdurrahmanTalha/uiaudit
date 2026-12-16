import { randomUUID } from 'node:crypto';
import { appendFile } from 'node:fs/promises';

const outputEntry = (name: string, value: string): string => {
  if (!value.includes('\n')) {
    return `${name}=${value}\n`;
  }

  const delimiter = `uiaudit_${randomUUID()}`;

  return `${name}<<${delimiter}\n${value}\n${delimiter}\n`;
};

export const setOutputs = async (
  env: NodeJS.ProcessEnv,
  outputs: Record<string, string | number>,
): Promise<boolean> => {
  const file = env.GITHUB_OUTPUT;

  if (!file) {
    return false;
  }

  await appendFile(
    file,
    Object.entries(outputs)
      .map(([name, value]) => outputEntry(name, String(value)))
      .join(''),
  );

  return true;
};

export const appendStepSummary = async (env: NodeJS.ProcessEnv, markdown: string): Promise<boolean> => {
  const file = env.GITHUB_STEP_SUMMARY;

  if (!file) {
    return false;
  }

  await appendFile(file, markdown.endsWith('\n') ? markdown : `${markdown}\n`);

  return true;
};
