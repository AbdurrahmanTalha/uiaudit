import { stableHash } from '@uiaudit/core';
import { DEFAULT_RECORDED_MODEL, RECORD_ENV, RECORD_ENV_ENABLED } from '../constants/index.js';
import type { ILlmProvider, ILlmRequest, IRecordedProviderOptions, IRecordingStore, TPromptPart, TRecordingEntry } from '../types/index.js';
import { createRecordingStore } from './recording-store.js';

const keyablePart = (part: TPromptPart) =>
  part.kind === 'text' ? part : { kind: part.kind, mediaType: part.mediaType, hash: stableHash(part.base64) };

export const recordingKey = (request: ILlmRequest): string =>
  stableHash(
    JSON.stringify({
      system: request.system,
      user: request.user.map(keyablePart),
      jsonSchema: request.jsonSchema ?? null,
      run: request.run,
    }),
  );

export const requestSearchText = (request: ILlmRequest): string =>
  [...request.system, ...request.user].map((part) => (part.kind === 'text' ? part.text : '')).join('\n');

const matchList = (entry: TRecordingEntry): string[] =>
  entry.match === undefined ? [] : Array.isArray(entry.match) ? entry.match : [entry.match];

const matchesText = (entry: TRecordingEntry, text: string): boolean => {
  const needles = matchList(entry);
  return needles.length > 0 && needles.every((needle) => text.includes(needle));
};

const runFits = (entry: TRecordingEntry, run: number): boolean => entry.run === undefined || entry.run === run;

export const findRecording = (entries: TRecordingEntry[], request: ILlmRequest): TRecordingEntry | undefined => {
  const key = recordingKey(request);
  const text = requestSearchText(request);
  const byKey = entries.find((entry) => entry.key === key);
  if (byKey) return byKey;
  const candidates = entries.filter((entry) => runFits(entry, request.run) && matchesText(entry, text));
  return candidates.find((entry) => entry.run === request.run) ?? candidates[0];
};

const shouldRecord = (options: IRecordedProviderOptions): boolean =>
  options.record ?? process.env[RECORD_ENV] === RECORD_ENV_ENABLED;

const recordFresh = async (store: IRecordingStore, upstream: ILlmProvider | undefined, request: ILlmRequest) => {
  if (!upstream) throw new Error('Recording needs an upstream provider to call.');
  const response = await upstream.send(request);
  await store.append({ key: recordingKey(request), run: request.run, response: response.text, raw: response.raw });
  return response;
};

export const createRecordedProvider = (options: IRecordedProviderOptions): ILlmProvider => {
  const store = createRecordingStore(options.recordings);
  const recording = shouldRecord(options);
  return {
    name: 'recorded',
    model: options.model ?? options.upstream?.model ?? DEFAULT_RECORDED_MODEL,
    async send(request) {
      const found = findRecording(await store.entries(), request);
      if (found) return { text: found.response, raw: found.raw };
      if (recording) return recordFresh(store, options.upstream, request);
      throw new Error(`No recorded LLM response matches request ${recordingKey(request)} (run ${request.run}) in ${options.recordings}.`);
    },
  };
};
