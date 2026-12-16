export interface IStylesExtract {
  rootVariables: Record<string, string>;
}

declare module '@uiaudit/core' {
  interface ISnapshotExt {
    styles: IStylesExtract;
  }
}
