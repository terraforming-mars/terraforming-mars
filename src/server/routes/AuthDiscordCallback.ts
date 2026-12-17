import * as responses from '../server/responses';
import {AuthCookies} from '@/server/server/auth/authcookies';
import {CookieName} from '@/server/server/auth/CookieName';
import prometheus from '@prometheus-io/client';
import {SessionId} from '@/server/auth/Session';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {getDiscordUser, toDiscordAuthUser} from '@/server/server/auth/discord';
import {paths} from '../../common/app/paths';
import {isDevelopment} from '@/server/utils/server';
import {RouteError} from './RouteError';
import {timingSafeEqual} from 'crypto';

const COOKIE_LIFETIME_SECONDS = 90 * 24 * 60 * 60;

/** Where `npm run dev` serves the client. Matches the Vite port in `vite.config.mts`. */
const DEV_CLIENT_ROOT = 'http://localhost:5173';

export const discordAuthMetrics = {
  logins: new prometheus.Counter({
    name: 'login_count',
    help: 'Number of logins, by result: success, failure, or bad_state when the OAuth state didn\'t match',
    labelNames: ['result'] as const,
    registers: [prometheus.register],
  }),
};

/** Receives the authentication response from Discord. */
export class AuthDiscordCallback extends Handler {
  public static readonly INSTANCE = new AuthDiscordCallback();

  public override async get(req: Request, res: Response, ctx: Context): Promise<void> {
    const expectedState = AuthCookies.extract(req, CookieName.oauthState);
    responses.clearCookie(res, CookieName.oauthState);
    const redirect = AuthCookies.takeLoginRedirect(req, res);
    if (!AuthDiscordCallback.isSameState(ctx.urlParams.stringOrUndefined('state'), expectedState)) {
      discordAuthMetrics.logins.inc({result: 'bad_state'});
      throw RouteError.forbidden('Login could not be verified. Try logging in again.');
    }
    let sessionId: SessionId;
    try {
      const code = ctx.urlParams.get('code');
      const discordUser = toDiscordAuthUser(await getDiscordUser(code));
      sessionId = await ctx.sessionManager.create(discordUser);
    } catch (e) {
      discordAuthMetrics.logins.inc({result: 'failure'});
      throw e;
    }
    discordAuthMetrics.logins.inc({result: 'success'});

    // Find or create user in your database
    // let user = await db.findUserByDiscordId(discordUser.id);
    // if (!user) {
    //   user = await db.createUser({discordId: discordUser.id, username: discordUser.username /* ...other data */});

    responses.setCookie(res, CookieName.sessionId, sessionId, {maxAge: COOKIE_LIFETIME_SECONDS});
    const destination = redirect ?? '/' + paths.LOGIN;
    // Discord returns to URL_ROOT (the server's port), so in dev send the browser back to Vite.
    responses.redirect(res, isDevelopment() ? DEV_CLIENT_ROOT + destination : destination);
  }

  // True when Discord sent back the `state` this browser's login started with.
  private static isSameState(state: string | undefined, expected: string | undefined): boolean {
    if (state === undefined || expected === undefined) {
      return false;
    }
    const a = Buffer.from(state);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
