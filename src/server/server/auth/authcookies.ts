import {Request} from '../../Request';
import {CookieName} from '@/server/server/auth/CookieName';

/** The value of the cookie `name`, or undefined when the request doesn't have it. */
function extract(req: Request, name: CookieName) {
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

export const AuthCookies = {
  extract,
} as const;
