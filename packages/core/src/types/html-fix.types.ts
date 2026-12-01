export interface IHtmlFixResult {
  file: string;
  applied: number;
  skipped: number;
  skippedReasons: string[];
}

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

export interface IHtmlAttr {
  name: string;
  value: string | null;
}

export interface IHtmlElement {
  name: string;
  attrs: IHtmlAttr[];
  start: number;
  startTagEnd: number;
  selfClosing: boolean;
}

export interface IHtmlElementRange extends IHtmlElement {
  contentEnd: number | null;
  end: number;
}

export interface ISelectorTarget {
  tag: string;
  attrs: Record<string, string>;
}

export interface IHtmlCloseTag {
  name: string;
  start: number;
  end: number;
}

export interface IHtmlTokens {
  opens: IHtmlElement[];
  closes: IHtmlCloseTag[];
}

export interface IPatchOutcome {
  html: string;
  error?: string;
}

export interface IScanResult<T> {
  value: T;
  next: number;
}

export interface ITagEvent {
  at: number;
  delta: number;
  end: number;
}
