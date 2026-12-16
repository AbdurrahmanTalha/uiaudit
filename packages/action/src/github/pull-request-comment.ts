import { readFile } from 'node:fs/promises';
import { DEFAULT_GITHUB_API_URL, PR_COMMENT_MARKER } from '../constants/index';
import type { IPullRequestTarget } from '../types/index';
import { pullRequestEventSchema } from '../validators/index';

const pullRequestNumber = async (eventPath: string | undefined): Promise<number | null> => {
  if (!eventPath) {
    return null;
  }

  const parsed = pullRequestEventSchema.safeParse(JSON.parse(await readFile(eventPath, 'utf8')));

  if (!parsed.success) {
    return null;
  }

  return parsed.data.pull_request?.number ?? parsed.data.number ?? null;
};

export const pullRequestTarget = async (
  env: NodeJS.ProcessEnv,
  token: string | undefined,
): Promise<IPullRequestTarget | null> => {
  const number = await pullRequestNumber(env.GITHUB_EVENT_PATH);

  if (number === null || !token || !env.GITHUB_REPOSITORY) {
    return null;
  }

  return { apiUrl: env.GITHUB_API_URL ?? DEFAULT_GITHUB_API_URL, repository: env.GITHUB_REPOSITORY, number, token };
};

export const postPullRequestComment = async (
  target: IPullRequestTarget,
  markdown: string,
  fetcher: typeof fetch,
): Promise<boolean> => {
  const response = await fetcher(`${target.apiUrl}/repos/${target.repository}/issues/${target.number}/comments`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${target.token}`,
      accept: 'application/vnd.github+json',
      'content-type': 'application/json',
    },
    body: JSON.stringify({ body: `${PR_COMMENT_MARKER}\n${markdown}` }),
  });

  return response.ok;
};
