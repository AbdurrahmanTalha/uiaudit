export type TCategory = 'physical' | 'communicational' | 'conceptual' | 'content' | 'accessibility';
export type TSeverity = 'error' | 'warning' | 'info';
export type TSeverityLevel = TSeverity | 'warn' | 'off';
export type TInteractionState = 'hover' | 'focus' | 'disabled';
export type TSuppressionKind = 'subtree' | 'next-element';

export interface IBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface INodeStyles {
  color: string;
  background: string;
  borderColor: string;
  borderRadius: string;
  borderWidth: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  padding: [number, number, number, number];
  margin: [number, number, number, number];
  gap: number;
  boxShadow: string;
  outline: string;
  textDecoration: string;
  opacity: number;
  cursor: string;
  display: string;
  position: string;
}

export interface ISuppressionMark {
  rules: string[];
  kind: TSuppressionKind;
  reason?: string;
  directiveId: string;
}

export interface IUINode {
  id: string;
  pageId: string;
  parentId: string | null;
  selector: string;
  path: string;
  tag: string;
  role: string | null;
  text: string;
  attrs: Record<string, string>;
  box: IBox;
  styles: INodeStyles;
  interactive: boolean;
  states?: Partial<Record<TInteractionState, Partial<INodeStyles>>>;
  suppressed?: ISuppressionMark[];
}
