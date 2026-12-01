export class AuthExpiredError extends Error {
  readonly code = 'auth-expired' as const;

  constructor(
    readonly profile: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

export const missingSessionMessage = (profile: string): string =>
  `No session for '${profile}'. Run \`uiaudit auth login ${profile}\`.`;

export const expiredSessionMessage = (profile: string): string =>
  `The session for '${profile}' is expired or not logged in. Run \`uiaudit auth login ${profile}\`.`;
