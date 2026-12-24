import * as responses from '../server/responses';
import {randomBytes} from 'crypto';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {RouteError} from './RouteError';
import {AuthCookies} from '@/server/server/auth/authcookies';
import {CookieName} from '@/server/server/auth/CookieName';
import {LoginProvider} from '@/common/app/LoginProvider';

const OAUTH_STATE_LIFETIME_SECONDS = 10 * 60;

/** The name of each login provider, as people read it. */
const PROVIDER_NAMES: Readonly<Record<LoginProvider, string>> = {
  discord: 'Discord',
  google: 'Google',
};

/**
 * Starts a login with a login provider.
 *
 * The provider sends the browser back to the matching `AuthCallback` with a code for the user's details.
 * To prevent CSRF, it also sets a random OAuth `state`, which the provider returns and `AuthCallback` checks.
 * The optional `redirect` parameter names the page on this server to return to once the login finishes.
 */
export abstract class AuthStart extends Handler {
  /** The provider this route logs users in with. */
  protected abstract readonly provider: LoginProvider;

  /** Builds the URL of the provider's login page, which sends the user back to this server with `state`. */
  protected abstract authorizeUrl(state: string): string;

  public override get(_req: Request, res: Response, ctx: Context): Promise<void> {
    if (!ctx.loginProviders.includes(this.provider)) {
      throw RouteError.forbidden(`Login with ${PROVIDER_NAMES[this.provider]} is not configured for this server.`);
    }
    const state = randomBytes(32).toString('base64url');
    // Lax, not Strict: the browser only sends it back on the redirect from the provider, which comes from another site.
    responses.setCookie(res, CookieName.oauthState, state, {maxAge: OAUTH_STATE_LIFETIME_SECONDS, sameSite: 'Lax'});
    AuthCookies.setLoginRedirect(res, ctx.urlParams.stringOrUndefined('redirect'), OAUTH_STATE_LIFETIME_SECONDS);
    responses.redirect(res, this.authorizeUrl(state));
    return Promise.resolve();
  }
}
