/** The names of the cookies the server sets. */
export const CookieName = {
  /** The cookie holding the session id of a logged-in user. */
  sessionId: 'sessionId',
  /** The cookie holding the OAuth `state` for a login in progress. */
  oauthState: 'oauthState',
  /** The cookie holding the page to return to when a login in progress finishes. */
  loginRedirect: 'loginRedirect',
} as const;
export type CookieName = typeof CookieName[keyof typeof CookieName];
