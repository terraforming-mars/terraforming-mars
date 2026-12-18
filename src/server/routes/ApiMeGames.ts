import * as responses from '../server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {Request} from '../Request';
import {Response} from '../Response';
import {Database} from '@/server/database/Database';
import {AccountSeat} from '@/server/server/auth/Account';
import {MyGame, MyGamesResponse} from '@/common/app/MyGamesResponse';
import {Phase} from '@/common/Phase';

/** The most games `api/me/games` lists. */
const MAX_GAMES = 100;

/** Lists the games in which the logged-in account holds a seat. */
export class ApiMeGames extends Handler {
  public static readonly INSTANCE = new ApiMeGames();

  public override async get(req: Request, res: Response, ctx: Context): Promise<void> {
    const accounts = Database.getInstance().accounts;
    if (ctx.account === undefined || accounts === undefined) {
      responses.unauthorized(req, res);
      return;
    }
    const seats = await accounts.getAccountSeats(ctx.account.id, MAX_GAMES);
    const games: Array<MyGame> = [];
    for (const seat of seats) {
      const game = await ApiMeGames.describe(seat, ctx);
      if (game !== undefined) {
        games.push(game);
      }
    }
    const response: MyGamesResponse = {games};
    responses.writeJson(res, response);
  }

  /*
   * Describes the game `seat` is in, from memory when the game is loaded and from the database otherwise.
   *
   * Undefined when the game can't be found.
   */
  private static async describe(seat: AccountSeat, ctx: Context): Promise<MyGame | undefined> {
    try {
      if (await ctx.gameLoader.isCached(seat.gameId)) {
        const game = await ctx.gameLoader.getGame(seat.gameId);
        if (game !== undefined) {
          return {
            gameId: seat.gameId,
            playerId: seat.playerId,
            otherPlayers: game.players.filter((p) => p.id !== seat.playerId).map((p) => p.name),
            generation: game.generation,
            finished: game.phase === Phase.END,
            createdTimeMillis: game.createdTime.getTime(),
            yourTurn: game.players.some((p) => p.id === seat.playerId && p.getWaitingFor() !== undefined),
          };
        }
      }
      const saved = await Database.getInstance().getGame(seat.gameId);
      return {
        gameId: seat.gameId,
        playerId: seat.playerId,
        otherPlayers: saved.players.filter((p) => p.id !== seat.playerId).map((p) => p.name),
        generation: saved.generation,
        finished: saved.phase === Phase.END,
        createdTimeMillis: saved.createdTimeMs,
        yourTurn: false,
      };
    } catch (e) {
      console.warn(`Cannot describe game ${seat.gameId} for ${seat.accountId}`, e);
      return undefined;
    }
  }
}
