import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { ILintTargetsOptions, ILintTargetsResult, IRuleDescription, IRuleListing } from '@uiaudit/cli';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ITestProject } from '../../cli/test/helpers/index';
import { createProject } from '../../cli/test/helpers/index';
import type { IMcpLintOutput, IMcpServerOptions, IToolResult } from '../src/index';
import { createMcpServer, handleExplainRule, handleLint, handleListRules } from '../src/index';

const textOf = (result: IToolResult): string => result.content.map((part) => part.text).join('');
const jsonOf = <T>(result: IToolResult): T => JSON.parse(textOf(result)) as T;

describe('mcp tools', () => {
  let project: ITestProject;
  let options: IMcpServerOptions;

  beforeAll(async () => {
    project = await createProject();
    options = { cwd: project.dir };
  });

  afterAll(async () => project.cleanup());

  it('lints inline html and returns JSON issues without raw data', async () => {
    const result = await handleLint(
      { html: '<!doctype html><title>Gen</title><button style="width:60px;height:30px"></button>', name: 'generated' },
      options,
    );

    expect(result.isError).toBeUndefined();

    const output = jsonOf<IMcpLintOutput>(result);

    expect(output.exitCode).toBe(1);

    const issue = output.issues.find((candidate) => candidate.ruleId === 'test/empty-button');

    expect(issue?.pageId).toBe('generated');
    expect(issue?.selectors.length).toBeGreaterThan(0);
    expect(Object.keys(issue ?? {})).not.toContain('data');
  });

  it('lints file targets', async () => {
    const output = jsonOf<IMcpLintOutput>(
      await handleLint({ targets: ['page.html'], rules: ['test/long-text'] }, options),
    );

    expect(output.exitCode).toBe(0);
    expect(output.issues.map((issue) => issue.ruleId)).toEqual(['test/long-text']);
  });

  it('passes only the profile name to the linter', async () => {
    const seen: ILintTargetsOptions[] = [];

    const runLint = async (lintOptions: ILintTargetsOptions): Promise<ILintTargetsResult> => {
      seen.push(lintOptions);

      throw new Error('stop');
    };

    const result = await handleLint({ targets: ['https://example.com/'], profile: 'member' }, { ...options, runLint });

    expect(result.isError).toBe(true);
    expect(seen[0]?.profile).toBe('member');
    expect(seen[0]?.targets).toEqual(['https://example.com/']);
  });

  it('rejects profile values that are not plain names', async () => {
    const result = await handleLint({ targets: ['page.html'], profile: '../../.uiaudit/auth/member.json' }, options);

    expect(result.isError).toBe(true);
  });

  it('explains a rule', async () => {
    const description = jsonOf<IRuleDescription>(await handleExplainRule({ rule: 'test/long-text' }, options));

    expect(description.options).toEqual([{ name: 'maxWords', type: 'number', required: false, defaultValue: 5 }]);
    expect(description.docs.why).toBe('Short text gets read.');

    const unknown = await handleExplainRule({ rule: 'test/nope' }, options);

    expect(unknown.isError).toBe(true);
  });

  it('lists rules with filters', async () => {
    const rules = jsonOf<IRuleListing[]>(await handleListRules({ plugin: 'test', enabledOnly: true }, options));

    expect(rules.map((rule) => rule.id)).toEqual(['test/empty-button', 'test/img-alt', 'test/long-text']);
  });

  it('serves the three tools over MCP', async () => {
    const server = createMcpServer(options);
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test', version: '0.0.0' });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    const tools = await client.listTools();

    expect(tools.tools.map((tool) => tool.name).sort()).toEqual(['explain_rule', 'lint', 'list_rules']);

    const called = await client.callTool({ name: 'explain_rule', arguments: { rule: 'test/empty-button' } });

    expect(JSON.stringify(called.content)).toContain('test/empty-button');
    await client.close();
    await server.close();
  });
});
