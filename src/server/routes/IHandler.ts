import {IGameLoader} from '../database/IGameLoader';
import {IPTracker} from '../server/IPTracker';
import {Request} from '../Request';
import {Response} from '../Response';
import {Clock} from '../../common/Timer';
import {SessionId} from '../auth/Session';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {Account} from '@/server/server/auth/Account';
import {LoginProvider} from '@/common/app/LoginProvider';
import {ISessionManager} from '../server/auth/SessionManager';
import {UrlParams} from './UrlParams';

// Processes a request for a specific path.
//
// Don't implement this directly, use `Handler`.
export interface IHandler {
  /**
   * Process an inbound HTTP request.
   *
   * @param req the inbound request
   * @param res the outbound response
   * @param ctx details about the inbound request
   */
  processRequest(req: Request, res: Response, ctx: Context): Promise<void>;
}

export type Context = {
  /** The inbound URL */
  url: URL,
  /** The IP inferred from the inbound request. */
  ip: string,
  gameLoader: IGameLoader,
  sessionManager: ISessionManager,
  ipTracker: IPTracker,
  ids: {
    serverId: string,
    statsId: string,
  },
  clock: Clock;
  // The session id from the inbound cookie
  sessionid?: SessionId;
  // The user associated with the session ID, if any.
  user?: AuthUser;
  /** The account of the logged-in user. Unset when not logged in, or when the database doesn't support accounts. */
  account?: Account;
  /** True when this server has Require Login turned on (`AUTH_ENABLED`). */
  requireLoginEnabled: boolean;
  /** The services a user can log in with on this server. */
  loginProviders: ReadonlyArray<LoginProvider>;
  urlParams: UrlParams,
}
