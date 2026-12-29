export interface IAttributeCondition {
  name: string;
  value?: string;
}

export interface ISimpleSelector {
  tag?: string;
  id?: string;
  classes: string[];
  attrs: IAttributeCondition[];
}

export interface ISelectorTarget {
  tag: string;
  attrs: Record<string, string>;
}
