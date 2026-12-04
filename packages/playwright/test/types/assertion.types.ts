import type { IToBeConsistentOptions } from '../../src/index.js';

export interface IConsistencyAssertion {
  toBeConsistent(options?: IToBeConsistentOptions): Promise<void>;
  not: { toBeConsistent(options?: IToBeConsistentOptions): Promise<void> };
}
