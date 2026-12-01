export type TPoolWorker<T> = (item: T, index: number) => Promise<void>;
