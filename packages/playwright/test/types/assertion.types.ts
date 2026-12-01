import type { IToBeConsistentOptions } from '../../src/index';

export interface IConsistencyAssertion {
  toBeConsistent(options?: IToBeConsistentOptions): Promise<void>;
  not: { toBeConsistent(options?: IToBeConsistentOptions): Promise<void> };
}
