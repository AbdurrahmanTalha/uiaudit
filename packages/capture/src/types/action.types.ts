export type TActionVerb =
  'click' | 'fill' | 'press' | 'wait' | 'hover' | 'check' | 'uncheck' | 'select' | 'goto' | 'waitfor';

export interface IParsedAction {
  verb: TActionVerb;
  raw: string;
  target?: string;
  value?: string;
}

export interface IActionResult {
  action: string;
  triggerLabel?: string;
}

export interface IStepActionsResult {
  actionTaken?: string;
  triggerLabel?: string;
  error?: string;
}

export interface IActionOptions {
  timeout?: number;
  allowHttpErrors?: boolean;
}
