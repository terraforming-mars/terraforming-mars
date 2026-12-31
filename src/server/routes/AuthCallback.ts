import * as responses from '../server/responses';
import {AuthCookies} from '@/server/server/auth/authcookies';
import {CookieName} from '@/server/server/auth/CookieName';
import prometheus from '@prometheus-io/client';
import {SessionId} from '@/server/auth/Session';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {LoginProvider} from '@/common/app/LoginProvider';
import {paths} from '../../common/app/paths';
import {isDevelopment} from '@/server/utils/server';
import {RouteError} from './RouteError';
import {timingSafeEqual} from 'crypto';
import {Database} from '@/server/database/Database';
import {Account, AccountId, newAccountId, toDisplayName} from '@/server/server/auth/Account';

const COOKIE_LIFETIME_SECONDS = 90 * 24 * 60 * 60;

/** Where `npm run dev` serves the client. Matches the Vite port in `vite.config.mts`. */
const DEV_CLIENT_ROOT = 'http://localhost:5173';

export const loginMetrics = {
  logins: new prometheus.Counter({
    name: 'login_count',
    help: 'Number of logins, by provider and result: success, failure, cancelled, or bad_state when the OAuth state didn\'t match',
    labelNames: ['provider', 'result'] as const,
    registers: [prometheus.register],
  }),
};

/** Receives a login provider's authentication response, and logs the user in. */
export abstract class AuthCallback extends Handler {
  /** The provider this route logs users in with. */
  protected abstract readonly provider: LoginProvider;

  /** Exchanges the `code` the provider sent back for the user it identifies. */
  protected abstract fetchAuthUser(code: string): Promise<AuthUser>;

  public override async get(req: Request, res: Response, ctx: Context): Promise<void> {
    const expectedState = AuthCookies.extract(req, CookieName.oauthState);
    responses.clearCookie(res, CookieName.oauthState);
    const redirect = AuthCookies.takeLoginRedirect(req, res);
    if (!AuthCallback.isSameState(ctx.urlParams.stringOrUndefined('state'), expectedState)) {
      loginMetrics.logins.inc({provider: this.provider, result: 'bad_state'});
      throw RouteError.forbidden('Login could not be verified. Try logging in again.');
    }
    // The provider sends `error` instead of `code` when the user cancels, or the login fails at the provider.
    const error = ctx.urlParams.stringOrUndefined('error');
    if (error !== undefined) {
      const cancelled = error === 'access_denied';
      if (!cancelled) {
        console.warn(`Login with ${this.provider} failed: ${error}`);
      }
      loginMetrics.logins.inc({provider: this.provider, result: cancelled ? 'cancelled' : 'failure'});
      const loginPage = '/' + paths.LOGIN + (redirect === undefined ? '' : '?redirect=' + encodeURIComponent(redirect));
      AuthCallback.sendTo(res, loginPage);
      return;
    }
    let sessionId: SessionId;
    let accountId: AccountId | undefined;
    try {
      const code = ctx.urlParams.get('code');
      const authUser = await this.fetchAuthUser(code);
      accountId = await AuthCallback.findOrCreateAccount(authUser);
      sessionId = await ctx.sessionManager.create(authUser, accountId);
    } catch (e) {
      loginMetrics.logins.inc({provider: this.provider, result: 'failure'});
      throw e;
    }
    loginMetrics.logins.inc({provider: this.provider, result: 'success'});

    responses.setCookie(res, CookieName.sessionId, sessionId, {maxAge: COOKIE_LIFETIME_SECONDS});
    AuthCallback.sendTo(res, redirect ?? '/' + (accountId === undefined ? paths.LOGIN : paths.ME));
  }

  /*
   * Finds the account `authUser` belongs to, creating one at their first login.
   *
   * Undefined when the database doesn't support accounts.
   */
  private static async findOrCreateAccount(authUser: AuthUser): Promise<AccountId | undefined> {
    const accounts = Database.getInstance().accounts;
    if (accounts === undefined) {
      return undefined;
    }
    const accountId = await accounts.getAccountIdForLogin(authUser.id);
    if (accountId !== undefined) {
      return accountId;
    }
    const account: Account = {id: newAccountId(), displayName: toDisplayName(authUser.name), createdTimeMillis: Date.now()};
    await accounts.createAccount(account, authUser.id);
    return account.id;
  }

  // Redirects to `destination`, a path on this server.
  private static sendTo(res: Response, destination: string): void {
    // The provider returns to URL_ROOT (the server's port), so in dev send the browser back to Vite.
    responses.redirect(res, isDevelopment() ? DEV_CLIENT_ROOT + destination : destination);
  }

  // True when the provider sent back the `state` this browser's login started with.
  private static isSameState(state: string | undefined, expected: string | undefined): boolean {
    if (state === undefined || expected === undefined) {
      return false;
    }
    const a = Buffer.from(state);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
