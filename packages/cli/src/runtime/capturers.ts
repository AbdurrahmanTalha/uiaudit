import type { ICaptureOptions, ICaptureResult, ICapturer, IPageSnapshot, ITarget } from '@uiaudit/core';
import type { IRecordingCapturer } from '../types/index.js';

export const recordingCapturer = (
  inner: ICapturer,
  selectPages?: (pages: IPageSnapshot[]) => IPageSnapshot[],
): IRecordingCapturer => {
  let recorded: IPageSnapshot[] = [];
  return {
    async capture(targets: ITarget[], options: ICaptureOptions): Promise<ICaptureResult> {
      const result = await inner.capture(targets, options);
      recorded = result.pages;
      return selectPages ? { ...result, pages: selectPages(result.pages) } : result;
    },
    close: () => inner.close(),
    snapshots: () => recorded,
  };
};
