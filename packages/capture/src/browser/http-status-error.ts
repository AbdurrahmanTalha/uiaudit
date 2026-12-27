import type { Response } from 'playwright';

export class HttpStatusError extends Error {
  constructor(response: Response) {
    super(`${response.url()} responded with HTTP ${response.status()}`);
    this.name = 'HttpStatusError';
  }
}
