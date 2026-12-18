import prometheus from '@prometheus-io/client';
import {Clock} from '../../common/Timer';
import {paths} from '../../common/app/paths';
import {Request} from '../Request';
import {Response} from '../Response';
import {SessionId} from '../auth/Session';
import {GameLoader} from '../database/GameLoader';
import {ApiCloneableGame} from '../routes/ApiCloneableGame';
import {ApiCreateGame} from '../routes/ApiCreateGame';
import {ApiGame} from '../routes/ApiGame';
import {ApiGameHistory} from '../routes/ApiGameHistory';
import {ApiGameLogs} from '../routes/ApiGameLogs';
import {ApiGames} from '../routes/ApiGames';
import {ApiHeapSnapshot} from '../routes/ApiHeapSnapshot';
import {ApiIPs} from '../routes/ApiIPs';
import {ApiLogout} from '../routes/ApiLogout';
import {ApiMe} from '../routes/ApiMe';
import {ApiMeGames} from '../routes/ApiMeGames';
import {ApiMetrics} from '../routes/ApiMetrics';
import {ApiPlayer} from '../routes/ApiPlayer';
import {ApiProfile} from '../routes/ApiProfile';
import {ApiSpectator} from '../routes/ApiSpectator';
import {ApiStats} from '../routes/ApiStats';
import {ApiWaitingFor} from '../routes/ApiWaitingFor';
import {Autopass} from '../routes/Autopass';
import {AuthDiscordCallback} from '../routes/AuthDiscordCallback';
import {AuthDiscordStart} from '../routes/AuthDiscordStart';
import {AuthGoogleCallback} from '@/server/routes/AuthGoogleCallback';
import {AuthGoogleStart} from '@/server/routes/AuthGoogleStart';
import {GameHandler} from '../routes/Game';
import {GamesOverview} from '../routes/GamesOverview';
import {Context, IHandler} from '../routes/IHandler';
import {Load} from '../routes/Load';
import {LoadGame} from '../routes/LoadGame';
import {Login} from '../routes/Login';
import {PlayerInput} from '../routes/PlayerInput';
import {Reset} from '../routes/Reset';
import {ServeApp} from '../routes/ServeApp';
import {ServeAsset} from '../routes/ServeAsset';
import {serverId, statsId} from '../utils/server-ids';
import {newIpBlocklist} from './IPBlocklist';
import {newIpTracker} from './IPTracker';
import {SessionManager} from './auth/SessionManager';
import {Database} from '@/server/database/Database';
import {AuthCookies} from '@/server/server/auth/authcookies';
import {CookieName} from '@/server/server/auth/CookieName';
import {AuthUser, configuredLoginProviders} from '@/server/server/auth/AuthUser';
import {Account} from '@/server/server/auth/Account';
import {getHerokuIpAddress} from './heroku';
import * as responses from './responses';
import {EndGameLog} from '../routes/EndGameLog';
import {UrlParams} from '../routes/UrlParams';
import {isObject} from '@/common/utils/utils';
import {stringToBoolean} from '@/server/database/utils';

const metrics = {
  request_count: new prometheus.Counter({
    name: 'http_request_count',
    help: 'Request count',
    registers: [prometheus.register],
    labelNames: ['path', 'method', 'logged_in'] as const,
  }),
  request_bytes: new prometheus.Histogram({
    name: 'http_request_bytes',
    help: 'Request bytes',
    registers: [prometheus.register],
    labelNames: ['path'] as const,
    buckets: [64, 256, 1024, 4096, 16384, 65536, 262144, 1048576, 4194304],
  }),
  latency: new prometheus.Histogram({
    name: 'http_request_latency',
    help: 'Request latency in milliseconds',
    registers: [prometheus.register],
    labelNames: ['path'] as const,
    buckets: [0, 0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000, 2500, 5000, 10000, 20000],
  }),
  response_count: new prometheus.Counter({
    name: 'http_response_count',
    help: 'Response count',
    registers: [prometheus.register],
    labelNames: ['code', 'path', 'method'] as const,
  }),
  response_bytes: new prometheus.Histogram({
    name: 'http_response_bytes',
    help: 'Response bytes',
    registers: [prometheus.register],
    labelNames: ['path'] as const,
    buckets: [64, 256, 1024, 4096, 16384, 65536, 262144, 1048576, 4194304],
  }),
};


const clock = new Clock();

const ips = (process.env.IP_BLOCKLIST ?? '').trim().split(' ');
const ipBlocklist = newIpBlocklist(ips);
const ipTracker = newIpTracker();

const handlers: Map<string, IHandler> = new Map(
  [
    ['', ServeApp.INSTANCE],
    [paths.ADMIN, ServeApp.INSTANCE],
    [paths.API_CLONEABLEGAME, ApiCloneableGame.INSTANCE],
    [paths.API_CREATEGAME, ApiCreateGame.INSTANCE],
    [paths.API_GAME, ApiGame.INSTANCE],
    [paths.API_GAME_HISTORY, ApiGameHistory.INSTANCE],
    [paths.API_GAME_LOGS, ApiGameLogs.INSTANCE],
    [paths.API_GAMES, ApiGames.INSTANCE],
    [paths.API_HEAP_SNAPSHOT, ApiHeapSnapshot.INSTANCE],
    [paths.API_IPS, ApiIPs.INSTANCE],
    [paths.API_LOGOUT, ApiLogout.INSTANCE],
    [paths.API_ME, ApiMe.INSTANCE],
    [paths.API_ME_GAMES, ApiMeGames.INSTANCE],
    [paths.API_METRICS, ApiMetrics.INSTANCE],
    [paths.API_PLAYER, ApiPlayer.INSTANCE],
    [paths.API_PROFILE, ApiProfile.INSTANCE],
    [paths.API_SPECTATOR, ApiSpectator.INSTANCE],
    [paths.API_STATS, ApiStats.INSTANCE],
    [paths.API_WAITING_FOR, ApiWaitingFor.INSTANCE],
    [paths.AUTH_DISCORD_CALLBACK, AuthDiscordCallback.INSTANCE],
    [paths.AUTH_DISCORD_START, AuthDiscordStart.INSTANCE],
    [paths.AUTH_GOOGLE_CALLBACK, AuthGoogleCallback.INSTANCE],
    [paths.AUTH_GOOGLE_START, AuthGoogleStart.INSTANCE],
    [paths.AUTOPASS, Autopass.INSTANCE],
    [paths.CARDS, ServeApp.INSTANCE],
    [paths.END_GAME_LOG, EndGameLog.INSTANCE],
    ['favicon.ico', ServeAsset.INSTANCE],
    [paths.GAME, GameHandler.INSTANCE],
    [paths.GAMES_OVERVIEW, GamesOverview.INSTANCE],
    [paths.HELP, ServeApp.INSTANCE],
    [paths.LOAD, Load.INSTANCE],
    [paths.LOAD_GAME, LoadGame.INSTANCE],
    [paths.LOGIN, Login.INSTANCE],
    [paths.ME, ServeApp.INSTANCE],
    [paths.ME_GAMES, ServeApp.INSTANCE],
    [paths.NEW_GAME, ServeApp.INSTANCE],
    [paths.PLAYER, ServeApp.INSTANCE],
    [paths.PLAYER_INPUT, PlayerInput.INSTANCE],
    [paths.RESET, Reset.INSTANCE],
    [paths.SPECTATOR, ServeApp.INSTANCE],
    ['sw.js', ServeAsset.INSTANCE],
    [paths.THE_END, ServeApp.INSTANCE],
  ],
);

function getIPAddress(req: Request): string {
  const herokuIpAddress = getHerokuIpAddress(req);
  if (herokuIpAddress !== undefined) {
    return herokuIpAddress;
  }
  const socketIpAddress = req.socket.address();
  if (isObject(socketIpAddress) && 'address' in socketIpAddress) {
    return '!' + socketIpAddress.address + '!';
  }
  if (typeof socketIpAddress === 'string') {
    return socketIpAddress;
  }
  return '';
}

function getHandler(pathname: string): IHandler | undefined {
  const handler: IHandler | undefined = handlers.get(pathname);
  if (handler !== undefined) {
    return handler;
  }
  if (pathname.startsWith('assets/')) {
    return ServeAsset.INSTANCE;
  }
  if (pathname.startsWith('chunks/')) {
    return ServeAsset.INSTANCE;
  }
  // Hashed Vite entry and component stylesheet (build/index.html points at them).
  if (/^main-[A-Za-z0-9_-]+\.js(\.map)?$/.test(pathname)) {
    return ServeAsset.INSTANCE;
  }
  if (/^client-[A-Za-z0-9_-]+\.css(\.map)?$/.test(pathname)) {
    return ServeAsset.INSTANCE;
  }
  return undefined;
}

// Metrics labels must survive a deploy: strip the Vite content hash from build files.
// assets/ stays aggregated as before; chunks keep their logical name.
export function metricsPathOf(pathname: string): string {
  if (pathname.startsWith('assets/')) {
    return 'assets/';
  }
  // Remove the hash part from the name, eg: main-A1b2C3d4.js => main.js
  return pathname.replace(/-[A-Za-z0-9_-]{8}(?=\.(?:js|css)(?:\.map)?$)/, '');
}

const AUTH_ENABLED = stringToBoolean(process.env.AUTH_ENABLED, false);
const LOGIN_PROVIDERS = configuredLoginProviders();

async function getAuthenticatedUser(req: Request): Promise<{user: AuthUser | undefined, account: Account | undefined, sessionid: SessionId | undefined}> {
  const sessionManager = SessionManager.getInstance();
  let user: AuthUser | undefined = undefined;
  let account: Account | undefined = undefined;
  let sessionid: SessionId | undefined = undefined;
  try {
    sessionid = AuthCookies.extract(req, CookieName.sessionId);
    if (sessionid !== undefined) {
      const session = sessionManager.get(sessionid);
      user = session?.authUser;
      if (session?.accountId !== undefined) {
        account = await Database.getInstance().accounts?.getAccount(session.accountId);
      }
    }
  } catch (e) {
    console.error('While extracting cookies', e);
  }
  return {user, account, sessionid};
}

export async function processRequest(req: Request, res: Response): Promise<void> {
  const start = process.hrtime.bigint();
  let metricsPathname = '_unknown_';
  let loggedIn = false;
  try {
    const ipAddress = getIPAddress(req);
    ipTracker.add(ipAddress);
    if (ipBlocklist.isBlocked(ipAddress)) {
      responses.notFound(req, res);
      return;
    }

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    if (req.url === undefined) {
      responses.notFound(req, res);
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);

    const pathname = url.pathname.substring(1); // Remove leading '/'
    const handler = getHandler(pathname);
    if (handler !== undefined) {
      metricsPathname = metricsPathOf(pathname);
      const {user, account, sessionid} = await getAuthenticatedUser(req);
      loggedIn = user !== undefined;
      const ctx: Context = {
        url: url,
        clock,
        gameLoader: GameLoader.getInstance(),
        sessionManager: SessionManager.getInstance(),
        ip: getIPAddress(req),
        ipTracker: ipTracker,
        ids: {
          serverId,
          statsId,
        },
        sessionid: sessionid,
        user: user,
        account: account,
        requireLoginEnabled: AUTH_ENABLED,
        loginProviders: LOGIN_PROVIDERS,
        urlParams: new UrlParams(url.searchParams),
      };

      await handler.processRequest(req, res, ctx);
    } else {
      responses.notFound(req, res);
    }
  } finally {
    const durationNanos = Number(process.hrtime.bigint() - start);
    const durationMillis = durationNanos / 1_000_000;
    metrics.request_count.inc({path: metricsPathname, method: req.method, logged_in: String(loggedIn)});
    metrics.request_bytes.observe({path: metricsPathname}, Number(req.headers['content-length'] || 0));
    metrics.response_count.inc({code: res.statusCode.toString(), path: metricsPathname, method: req.method});
    metrics.response_bytes.observe({path: metricsPathname}, Number(res.getHeader('content-length') || 0));
    metrics.latency.observe({path: metricsPathname}, Number(durationMillis));
  }
}
