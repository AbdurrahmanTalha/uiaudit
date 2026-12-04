import type { z } from 'zod';
import type { recordingEntrySchema, recordingFileSchema } from '../validators/recording.validators.js';

export type TRecordingEntry = z.infer<typeof recordingEntrySchema>;
export type TRecordingFile = z.infer<typeof recordingFileSchema>;

export interface IRecordingStore {
  entries(): Promise<TRecordingEntry[]>;
  append(entry: TRecordingEntry): Promise<void>;
}
