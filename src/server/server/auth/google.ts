import {DEFAULT_URL_ROOT} from '@/common/constants';
import {AuthUser, authUserId} from '@/server/server/auth/AuthUser';

/** The body Google sends with a failed token request. */
type TokenError = {
  error?: string,
  error_description?: string,
}

type TokenData = {
  access_token: string,
  expires_in: number,
  id_token: string,
  scope: string,
  token_type: string,
}

/** A Google user, as Google's OpenID Connect userinfo endpoint describes them with the `openid profile` scope. */
export type GoogleUser = {
  /** The user's id, unique across Google and never reused. */
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  /** The URL of the user's profile picture. */
  picture?: string;
  locale?: string;
};

/**
 * Keeps only the parts of `user` that a login session needs.
 *
 * The name is the user's given name, then their full name, then `Google user`. Players see it, so the given name
 * comes first, to keep a full name private.
 */
export function toGoogleAuthUser(user: GoogleUser): AuthUser {
  const authUser: AuthUser = {
    id: authUserId('google', user.sub),
    provider: 'google',
    // TODO(kberg): Let players choose the name their seat shows, instead of one from Google.
    name: user.given_name || user.name || 'Google user',
  };
  if (user.picture) {
    authUser.avatar = user.picture;
  }
  return authUser;
}

const URL_ROOT = process.env.URL_ROOT || DEFAULT_URL_ROOT;
const REDIRECT_URI = `${URL_ROOT}/auth/google/callback`;
const SCOPE = 'openid profile';
/** How long to wait for each call to Google. */
const FETCH_TIMEOUT_MS = 10_000;

/** Builds the URL of Google's login page, which sends the user back to this server's callback with `state`. */
export function googleAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    response_type: 'code',
    scope: SCOPE,
    redirect_uri: REDIRECT_URI,
    state,
  });
  return 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString();
}

/** Exchanges the `code` Google sent back for the user it identifies. */
export async function getGoogleUser(code: string): Promise<GoogleUser> {
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      grant_type: 'authorization_code',
      redirect_uri: REDIRECT_URI,
      code,
    }),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (tokenResponse.ok === false) {
    // Google's error codes, such as redirect_uri_mismatch, aren't secret, and say what's wrong with the client setup.
    let reason = tokenResponse.statusText;
    try {
      const body: TokenError = await tokenResponse.json();
      reason = `${body.error}: ${body.error_description}`;
    } catch {
      // Not JSON. Keep the status text.
    }
    console.error(`Error fetching Google auth token: ${tokenResponse.status} ${reason}`);
    throw new Error(`${tokenResponse.status} - for URL root ${URL_ROOT}`);
  }
  const tokenData: TokenData = await tokenResponse.json();

  const userResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      authorization: `${tokenData.token_type} ${tokenData.access_token}`,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (userResponse.ok === false) {
    console.error('Error fetching Google user: ' + userResponse.status + ' ' + userResponse.statusText);
    throw new Error(`Fetching user: ${userResponse.status}`);
  }
  return userResponse.json();
}
