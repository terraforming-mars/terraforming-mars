import * as responses from '../server/responses';
import {Handler} from './Handler';
import {Context} from './IHandler';
import {GameLogs} from './GameLogs';
import {Request} from '../Request';
import {Response} from '../Response';
import {RouteError} from './RouteError';
import {isPlayerId} from '@/common/Types';

export class ApiGameLogs extends Handler {
  public static readonly INSTANCE = new ApiGameLogs();
  private constructor(private gameLogs = new GameLogs()) {
    super();
  }

  public override async get(_req: Request, res: Response, ctx: Context): Promise<void> {
    const id = ctx.urlParams.participantId('id');
    const generation = ctx.urlParams.numberOrUndefined('generation');
    const from = ctx.urlParams.numberOrUndefined('from');
    const last = ctx.urlParams.numberOrUndefined('last');
    const game = await ctx.gameLoader.getGame(id);
    if (game === undefined) {
      throw RouteError.notFound('game not found');
    }
    if (isPlayerId(id) && !this.isPlayerUser(game.getPlayerById(id), ctx)) {
      throw RouteError.forbidden();
    }
    if (from !== undefined) {
      const cursor = last === undefined ? undefined : {lines: from, timestamp: last};
      responses.writeJson(res, this.gameLogs.getLogUpdate(id, game, cursor));
      return;
    }
    const logs = this.gameLogs.getLogsForGameView(id, game, generation);
    responses.writeJson(res, logs);
  }
}

