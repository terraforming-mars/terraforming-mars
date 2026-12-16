import * as responses from '../server/responses';
import {Server} from '../models/ServerModel';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {RouteError} from './RouteError';
import {IPlayer} from '@/server/IPlayer';
import {stringToBoolean} from '@/server/database/utils';

export class ApiPlayer extends Handler {
  public static readonly INSTANCE = new ApiPlayer();

  /**
   * `allowMultipleSeats` lets one user claim several seats in the same game, which is useful for testing.
   */
  public constructor(private readonly allowMultipleSeats = stringToBoolean(process.env.AUTH_ALLOW_MULTIPLE_SEATS, false)) {
    super();
  }

  public override async get(req: Request, res: Response, ctx: Context): Promise<void> {
    const playerId = ctx.urlParams.playerId('id');
    const game = await ctx.gameLoader.getGame(playerId);
    if (game === undefined) {
      throw RouteError.notFound();
    }
    let player: IPlayer;
    try {
      player = game.getPlayerById(playerId);
    } catch (err) {
      console.warn(`unable to find player ${playerId}`, err);
      throw RouteError.notFound();
    }

    await this.maybeClaimSeat(player, ctx);
    if (!this.isPlayerUser(player, ctx)) {
      if (this.requiresLogin(game, ctx)) {
        if (ctx.user === undefined) {
          responses.unauthorized(req, res);
        } else {
          responses.loginRequired(req, res, game.spectatorId);
        }
        return;
      }
      throw RouteError.forbidden();
    }

    ctx.ipTracker.addParticipant(playerId, ctx.ip);
    responses.writeJson(res, ctx, Server.getPlayerModel(player));
  }

  /**
   * Gives an unclaimed seat in a game that requires login to the logged-in caller.
   *
   * The seat takes the caller's Discord display name, or their username when they have none.
   *
   * A caller who already holds another seat in the game doesn't get this one, unless `allowMultipleSeats` is set.
   */
  private async maybeClaimSeat(player: IPlayer, ctx: Context): Promise<void> {
    const user = ctx.user;
    if (!this.requiresLogin(player.game, ctx) || player.user !== undefined || user === undefined) {
      return;
    }
    if (!this.allowMultipleSeats && player.game.players.some((p) => p.user === user.id)) {
      return;
    }
    const previousName = player.name;
    player.user = user.id;
    player.name = user.global_name ?? user.username;
    try {
      await ctx.gameLoader.saveSeatOwners(player.game);
    } catch (e) {
      player.user = undefined;
      player.name = previousName;
      throw e;
    }
  }
}
