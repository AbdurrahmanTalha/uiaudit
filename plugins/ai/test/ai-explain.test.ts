import { describe, expect, it } from 'vitest';
import { aiExplain, createLlmService, createRecordedProvider } from '@uiaudit/plugin-ai';
import { fixtureLintResult, recordingPath } from './fixtures/index.js';

describe('aiExplain', () => {
  it('adds explanations and an impact rank without adding issues', async () => {
    const llm = createLlmService(createRecordedProvider({ recordings: recordingPath('explain') }));
    const input = fixtureLintResult();
    const output = await aiExplain(input, llm);
    expect(output.issues).toHaveLength(input.issues.length);
    expect(output.issues[1]?.data).toMatchObject({ aiImpact: 'high', aiImpactRank: 1 });
    expect(output.issues[0]?.data).toMatchObject({ aiImpact: 'medium', aiImpactRank: 2 });
    expect(output.issues[0]?.data?.aiExplanation).toContain('books an appointment');
    expect(output.issues[2]?.data).toBeUndefined();
    expect(input.issues[0]?.data).toBeUndefined();
  });
});
