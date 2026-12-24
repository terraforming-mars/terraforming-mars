import * as responses from '@/server/server/responses';
import {Request} from '../../Request';
import {Response} from '@/server/Response';
import {CookieName} from '@/server/server/auth/CookieName';

/* A stand-in origin for resolving paths, so `localPath` can see where a browser would really go. */
const LOCAL_ORIGIN = 'http://localhost';

/**
 * The path on this server that `url` names, such as `/player?id=p123`, else undefined.
 *
 * Refuses anything a browser would resolve to another site, such as `//evil.com`, `/\evil.com`, or a path with
 * a tab or newline after the first slash. The result is the path as a browser resolves it, without those characters.
 */
function localPath(url: string | undefined): string | undefined {
  if (url === undefined || !url.startsWith('/')) {
    return undefined;
  }
  const resolved = URL.parse(url, LOCAL_ORIGIN);
  // A path like `/.//evil.com` resolves to `//evil.com`, which a browser takes to another site.
  if (resolved === null || resolved.origin !== LOCAL_ORIGIN || resolved.pathname.startsWith('//')) {
    return undefined;
  }
  return resolved.pathname + resolved.search + resolved.hash;
}

/**
 * Remembers `url` as the page to return to when the login in progress finishes.
 *
 * Forgets any earlier page when `url` is undefined or isn't a path on this server.
 */
function setLoginRedirect(res: Response, url: string | undefined, maxAge: number): void {
  const path = localPath(url);
  if (path === undefined) {
    responses.clearCookie(res, CookieName.loginRedirect);
  } else {
    // Lax, not Strict: the browser only sends it back on the redirect from the login provider, which comes from another site.
    responses.setCookie(res, CookieName.loginRedirect, encodeURIComponent(path), {maxAge, sameSite: 'Lax'});
  }
}

/**
 * The page to return to now that the login has finished, or undefined when there is none.
 *
 * Clears the cookie, so a later login doesn't return to the same page.
 */
function takeLoginRedirect(req: Request, res: Response): string | undefined {
  const cookie = extract(req, CookieName.loginRedirect);
  if (cookie === undefined) {
    return undefined;
  }

  try {
    responses.clearCookie(res, CookieName.loginRedirect);
    const path = localPath(decodeURIComponent(cookie));
    if (path !== undefined) {
      return path;
    }
  } catch (e) {
    console.warn('While processing redirect cookie', e);
  }
  console.warn('Ignoring an invalid login redirect cookie', cookie);
  return undefined;
}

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
  setLoginRedirect,
  takeLoginRedirect,
} as const;
