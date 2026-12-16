import { BROWSER_NOT_INSTALLED_MESSAGE } from '../constants/index';

export class BrowserNotInstalledError extends Error {
  constructor(options?: ErrorOptions) {
    super(BROWSER_NOT_INSTALLED_MESSAGE, options);
    this.name = 'BrowserNotInstalledError';
  }
}
