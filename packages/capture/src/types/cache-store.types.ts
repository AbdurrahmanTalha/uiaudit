import type { IPageSnapshot } from '@uiaudit/core';

export interface ISnapshotCache {
  read(profile: string | null, key: string): Promise<IPageSnapshot | null>;
  write(profile: string | null, key: string, snapshot: IPageSnapshot): Promise<void>;
}
