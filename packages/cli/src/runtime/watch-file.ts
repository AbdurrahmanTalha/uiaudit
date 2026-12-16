import { watch } from 'node:fs';
import { WATCH_DEBOUNCE_MS } from '../constants/index';

export const watchFile = (path: string, onChange: () => Promise<void>, signal: AbortSignal): Promise<void> =>
  new Promise((resolvePromise) => {
    let timer: NodeJS.Timeout | null = null;
    let running = Promise.resolve();

    const schedule = (): void => {
      if (timer) {
        clearTimeout(timer);
      }

      timer = setTimeout(() => {
        running = running.then(onChange, onChange);
      }, WATCH_DEBOUNCE_MS);
    };

    const watcher = watch(path, schedule);

    signal.addEventListener(
      'abort',
      () => {
        if (timer) {
          clearTimeout(timer);
        }

        watcher.close();
        void running.finally(() => resolvePromise());
      },
      { once: true },
    );
  });

export const abortOnInterrupt = (): AbortSignal => {
  const controller = new AbortController();

  process.once('SIGINT', () => controller.abort());

  return controller.signal;
};
