export type TAxeTargetMap = Record<string, string>;

export interface IAxeTargetNode {
  id: string;
  selector: string;
}

export interface IAxeTargetLookup {
  targets: string[];
  nodes: IAxeTargetNode[];
}

declare module '@uiaudit/core' {
  interface ISnapshotExt {
    'axe-targets': TAxeTargetMap;
  }
}
