import {Request} from '../../Request';

// TODO enum of CookieNames perhaps

/** The cookie holding the session id of a logged-in user. */
export const sessionIdCookieName = 'sessionId';
/** The cookie holding the OAuth `state` for a login in progress. */
export const oauthStateCookieName = 'oauthState';

/** The value of the cookie `name`, or undefined when the request doesn't have it. */
export function extract(req: Request, name: string) {
  const cookieHeader = req.headers.cookie;

  if (cookieHeader) {
    for (const cookie of cookieHeader.split(';')) {
      const [cookieName, value] = cookie.trim().split('=');
      if (cookieName === name) {
        return value;
      }
    }
  }
  return undefined;
}
