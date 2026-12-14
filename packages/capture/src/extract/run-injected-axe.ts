import type { IAxeGlobalWindow } from '../types/index';

export function runInjectedAxe(): Promise<unknown> {
  const axe = (window as unknown as IAxeGlobalWindow).axe;

  if (!axe) {
    throw new Error('axe-core is not injected');
  }

  return axe.run(document, { resultTypes: ['violations', 'incomplete'] });
}
