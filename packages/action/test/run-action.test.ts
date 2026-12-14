import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { ITestProject } from '../../cli/test/helpers/index';
import { createProject } from '../../cli/test/helpers/index';
import { readActionInputs, runAction } from '../src/index';

describe('runAction', () => {
  let project: ITestProject;
  beforeEach(async () => {
    project = await createProject();
  });
  afterEach(async () => project.cleanup());

  it('writes the step summary, SARIF, annotations and outputs', async () => {
    const summaryFile = join(project.dir, 'summary.md');
    const outputFile = join(project.dir, 'outputs.txt');
    await writeFile(summaryFile, '');
    await writeFile(outputFile, '');
    let stdout = '';
    const outcome = await runAction({
      cwd: project.dir,
      env: {
        INPUT_TARGETS: 'page.html',
        'INPUT_FAIL-ON-ISSUES': 'false',
        GITHUB_STEP_SUMMARY: summaryFile,
        GITHUB_OUTPUT: outputFile,
      },
      stdout: (text) => {
        stdout += text;
      },
    });
    expect(outcome.exitCode).toBe(1);
    expect(outcome.stepExitCode).toBe(0);
    expect(outcome.summaryWritten).toBe(true);
    expect(outcome.commentPosted).toBe(false);
    expect(await readFile(summaryFile, 'utf8')).toContain('test/empty-button');
    const sarif = JSON.parse(await readFile(outcome.sarifPath, 'utf8')) as {
      version: string;
      runs: { results: unknown[] }[];
    };
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0]?.results.length).toBe(3);
    expect(stdout).toContain('::error');
    expect(outcome.annotations).toBe(3);
    const outputs = await readFile(outputFile, 'utf8');
    expect(outputs).toContain('exit-code=1');
    expect(outputs).toContain('errors=1');
    expect(outputs).toContain('warnings=2');
  });

  it('posts the summary as a pull request comment when asked', async () => {
    const eventFile = join(project.dir, 'event.json');
    await writeFile(eventFile, JSON.stringify({ pull_request: { number: 7 } }));
    const requests: { url: string; body: string; auth: string }[] = [];
    const fakeFetch = (async (url: string | URL | Request, init?: RequestInit) => {
      requests.push({
        url: String(url),
        body: String(init?.body),
        auth: String((init?.headers as Record<string, string> | undefined)?.authorization),
      });
      return new Response('{}', { status: 201 });
    }) as typeof fetch;
    const outcome = await runAction({
      cwd: project.dir,
      env: {
        INPUT_TARGETS: 'page.html',
        INPUT_COMMENT: 'true',
        'INPUT_GITHUB-TOKEN': 'token-123',
        'INPUT_SARIF-FILE': 'reports/out.sarif',
        GITHUB_EVENT_PATH: eventFile,
        GITHUB_REPOSITORY: 'acme/site',
        GITHUB_API_URL: 'https://api.example.test',
      },
      stdout: () => undefined,
      fetch: fakeFetch,
    });
    expect(outcome.commentPosted).toBe(true);
    expect(outcome.stepExitCode).toBe(1);
    expect(outcome.sarifPath).toBe(join(project.dir, 'reports/out.sarif'));
    expect(requests[0]?.url).toBe('https://api.example.test/repos/acme/site/issues/7/comments');
    expect(requests[0]?.auth).toBe('Bearer token-123');
    expect(requests[0]?.body).toContain('uiaudit-summary');
  });

  it('parses action inputs', () => {
    expect(
      readActionInputs({
        INPUT_TARGETS: 'a.html, b.html\nhttps://x.test',
        'INPUT_MAX-WARNINGS': '3',
      }),
    ).toMatchObject({
      targets: ['a.html', 'b.html', 'https://x.test'],
      maxWarnings: 3,
      failOnIssues: true,
      comment: false,
      sarifFile: 'uiaudit.sarif',
    });
  });
});
