import * as responses from '../server/responses';
import {randomBytes} from 'crypto';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {RouteError} from './RouteError';
import {discordAuthorizeUrl} from '../server/auth/discord';
import {CookieName} from '@/server/server/auth/CookieName';

const OAUTH_STATE_LIFETIME_SECONDS = 10 * 60;

/**
 * Starts a Discord login.
 *
 * Discord sends the browser back to `AuthDiscordCallback` with a code for the user's details.
 * To prevent CSRF, it also sets a random OAuth `state`, which Discord returns and `AuthDiscordCallback` checks.
 */
export class AuthDiscordStart extends Handler {
  public static readonly INSTANCE = new AuthDiscordStart();
  private constructor() {
    super();
  }

  public override get(_req: Request, res: Response, _ctx: Context): Promise<void> {
    if (!process.env.DISCORD_CLIENT_ID) {
      throw RouteError.forbidden('Auth is not configured for this server.');
    }
    const state = randomBytes(32).toString('base64url');
    // Lax, not Strict: the browser only sends it back on the redirect from Discord, which comes from another site.
    responses.setCookie(res, CookieName.oauthState, state, {maxAge: OAUTH_STATE_LIFETIME_SECONDS, sameSite: 'Lax'});
    responses.redirect(res, discordAuthorizeUrl(state));
    return Promise.resolve();
  }
}
