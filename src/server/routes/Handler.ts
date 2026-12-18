import * as responses from '../server/responses';
import prometheus from '@prometheus-io/client';
import {IHandler, Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {AuthUserId, authUserId} from '@/server/server/auth/AuthUser';
import {SeatOwner} from '@/server/server/auth/Account';
import {IPlayer} from '@/server/IPlayer';
import {IGame} from '@/server/IGame';
import {RouteError} from './RouteError';
import {assertNever} from '../../common/utils/utils';

export type Options = {
  validateServerId: boolean;
  validateStatsId: boolean;
  auth: boolean;
}

const DISCORD_ADMIN_USER_IDS: Array<AuthUserId> = [];

export const handlerMetrics = {
  seatChecks: new prometheus.Counter({
    name: 'seat_check_count',
    help: 'Number of requests for a seat in a game that requires login, by whether the caller holds the seat',
    labelNames: ['result'] as const,
    registers: [prometheus.register],
  }),
};

{
  const idsString = process.env.DISCORD_ADMIN_USER_IDS ?? '';
  for (const entry of idsString.split(';')) {
    const idString = entry.trim();
    if (idString === '') {
      continue;
    }
    // Discord snowflakes are 64-bit, so they exceed Number.MAX_SAFE_INTEGER. They're
    // validated as positive digit strings.
    if (!/^[1-9][0-9]*$/.test(idString)) {
      console.error('invalid discord admin id ' + idString);
      continue;
    }
    DISCORD_ADMIN_USER_IDS.push(authUserId('discord', idString));
  }
}

/**
 * Processes an inbound HTTP request, and behaves as middleware.
 *
 * Inbound calls are passed to processRequest, which are then handed off to get post and put.
 * Subclasses should implemented get, post, and put, as expected.
 */
export abstract class Handler implements IHandler {
  private options: Options;
  constructor(options?: Partial<Options>) {
    this.options = {
      validateServerId: options?.validateServerId === true,
      validateStatsId: options?.validateStatsId === true,
      auth: options?.auth === true,
    };
  }

  /**
   * True when the caller may act for `userId`: either nobody owns it, the caller is that user, or the caller is an admin.
   *
   * A false result doesn't say whether the caller isn't logged in (401) or is someone else (403).
   */
  protected isUser(userId: SeatOwner | undefined, ctx: Context): boolean {
    // Nobody's data to protect
    if (userId === undefined) {
      return true;
    }
    if (this.isOwner(userId, ctx)) {
      return true;
    }
    return ctx.user !== undefined && DISCORD_ADMIN_USER_IDS.includes(ctx.user.id);
  }

  /** True when `owner` is the caller, by their account or by their login. */
  protected isOwner(owner: SeatOwner | undefined, ctx: Context): boolean {
    return owner !== undefined && (owner === ctx.account?.id || owner === ctx.user?.id);
  }

  /** True when `game` requires login and this server has Require Login turned on. */
  protected requiresLogin(game: IGame, ctx: Context): boolean {
    return ctx.requireLoginEnabled && game.gameOptions.experiment?.auth === true;
  }

  /**
   * True when the caller may see and act as `player`.
   *
   * When the server has Require Login turned off, anyone may. In a game that requires login, nobody may use a seat
   * until it's claimed.
   */
  protected isPlayerUser(player: IPlayer, ctx: Context): boolean {
    if (!ctx.requireLoginEnabled) {
      return true;
    }
    if (!this.requiresLogin(player.game, ctx)) {
      return this.isUser(player.owner, ctx);
    }
    const authorized = player.owner !== undefined && this.isUser(player.owner, ctx);
    handlerMetrics.seatChecks.inc({result: authorized ? 'authorized' : 'unauthorized'});
    return authorized;
  }

  private isServerIdValid(ctx: Context): boolean {
    if (ctx.user !== undefined && DISCORD_ADMIN_USER_IDS.includes(ctx.user.id)) {
      return true;
    }
    const serverId = ctx.urlParams.stringOrUndefined('serverId');
    return serverId === ctx.ids.serverId;
  }

  private isStatsIdValid(ctx: Context): boolean {
    const serverId = ctx.urlParams.stringOrUndefined('serverId');
    return serverId !== null && serverId === ctx.ids.statsId;
  }

  /* Routes are async, so a thrown RouteError surfaces as a rejection, not a synchronous throw. */
  private handleError(e: unknown, req: Request, res: Response): void {
    if (e instanceof RouteError) {
      switch (e.kind) {
      case 'badRequest':
        responses.badRequest(req, res, e.detail);
        break;
      case 'contentTooLarge':
        responses.contentTooLarge(req, res);
        break;
      case 'forbidden':
        responses.forbidden(req, res, e.detail);
        break;
      case 'internalServerError':
        responses.internalServerError(req, res, e.detail);
        break;
      case 'notFound':
        responses.notFound(req, res, e.detail);
        break;
      default:
        assertNever(e.kind);
      }
      return;
    }
    responses.internalServerError(req, res, e);
  }

  public async processRequest(req: Request, res: Response, ctx: Context): Promise<void> {
    try {
      if (this.options.validateServerId && !this.isServerIdValid(ctx)) {
        throw RouteError.forbidden();
      }

      if (this.options.validateStatsId) {
        if (this.isServerIdValid(ctx)) {
          responses.downgradeRedirect(req, res, ctx);
          return Promise.resolve();
        }

        if (!this.isStatsIdValid(ctx)) {
          throw RouteError.forbidden();
        }
      }

      switch (req.method) {
      case 'GET':
        return await this.get(req, res, ctx);
      case 'POST':
        return await this.post(req, res, ctx);
      case 'PUT':
        return await this.put(req, res, ctx);
      default:
        throw RouteError.badRequest('Bad method');
      }
    } catch (e) {
      this.handleError(e, req, res);
      return Promise.resolve();
    }
  }

  public get(_req: Request, _res: Response, _ctx: Context): Promise<void> {
    throw RouteError.notFound();
  }
  public put(_req: Request, _res: Response, _ctx: Context): Promise<void> {
    throw RouteError.notFound();
  }
  public post(_req: Request, _res: Response, _ctx: Context): Promise<void> {
    throw RouteError.notFound();
  }
}
