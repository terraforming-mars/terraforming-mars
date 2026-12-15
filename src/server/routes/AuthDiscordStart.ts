import * as responses from '../server/responses';
import {randomBytes} from 'crypto';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {RouteError} from './RouteError';
import {discordAuthorizeUrl} from '../server/auth/discord';
import {oauthStateCookieName} from '../server/auth/authcookies';

const OAUTH_STATE_LIFETIME_SECONDS = 10 * 60;

/** Starts a Discord login, remembering a random OAuth `state` that `AuthDiscordCallback` checks when Discord sends the user back. */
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
    responses.setCookie(res, oauthStateCookieName, state, {maxAge: OAUTH_STATE_LIFETIME_SECONDS, sameSite: 'Lax'});
    responses.redirect(res, discordAuthorizeUrl(state));
    return Promise.resolve();
  }
}
