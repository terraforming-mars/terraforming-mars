import {createHash} from 'crypto';
import {gzipSync} from 'zlib';
import {InputResponse} from '@/common/inputs/InputResponse';
import {GameId} from '@/common/Types';
import {IGameLoader} from './database/IGameLoader';
import {IGame} from './IGame';
import {IPlayer} from './IPlayer';
import {Server} from './models/ServerModel';

const TFMBOT_URL = process.env.TFMBOT_URL || 'https://tfmbot.com/api/tm/move';
const FETCH_TIMEOUT_MS = 60_000;
/** How often in a row the bot may give an answer the game doesn't take. */
const MAX_REFUSED = 5;

type Refused = {
  requestId: string | undefined;
  message: string;
};

/**
 * The player behind the seats marked as `bot`.
 *
 * It runs at tfmbot.com. This server sends it what a person in that seat would see, and gets back the answer to the
 * question the seat is asked. Player names, ids and private log messages are not sent.
 */
export class TfmBot {
  public static readonly INSTANCE = new TfmBot();
  /** The games in which the bot is thinking. */
  private readonly thinking = new Set<GameId>();

  public constructor(private readonly url = TFMBOT_URL) {
  }

  /**
   * Answers every question the bots of `game` are asked, until it's a person's turn.
   *
   * A request that fails is not repeated here: call this again later.
   */
  public async play(game: IGame, gameLoader: IGameLoader): Promise<void> {
    if (this.thinking.has(game.id) || !game.players.some((player) => player.bot)) {
      return;
    }
    this.thinking.add(game.id);
    try {
      let refused: Array<Refused> = [];
      while (refused.length < MAX_REFUSED) {
        // An undo replaces the game, so it is looked up each time.
        const current = await gameLoader.getGame(game.id);
        const player = current?.players.find((p) => p.bot && this.isAsked(p));
        if (current === undefined || player === undefined) {
          return;
        }
        const requestId = player.requestId;
        refused = refused.filter((r) => r.requestId === requestId);
        const answer = await this.ask(player, refused);
        if (await gameLoader.getGame(game.id) !== current || player.requestId !== requestId) {
          continue;
        }
        try {
          player.process(answer);
        } catch (err) {
          refused.push({requestId, message: err instanceof Error ? err.message : String(err)});
        }
      }
      console.warn(`TFMBot has no answer the game takes: ${game.id}`, refused);
    } catch (err) {
      console.warn(`TFMBot did not answer: ${game.id}`, err);
    } finally {
      this.thinking.delete(game.id);
    }
  }

  private isAsked(player: IPlayer): boolean {
    const input = player.getWaitingFor();
    return input !== undefined && !input.optional;
  }

  private async ask(player: IPlayer, refused: ReadonlyArray<Refused>): Promise<InputResponse> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Encoding': 'gzip',
        'User-Agent': 'terraforming-mars',
      },
      body: gzipSync(JSON.stringify(this.toRequest(player, refused))),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`${response.status} ${(await response.text()).slice(0, 200)}`);
    }
    return (await response.json()).answer;
  }

  private toRequest(player: IPlayer, refused: ReadonlyArray<Refused>) {
    const {id, ...view} = Server.getPlayerModel(player);
    return {
      // Tells the bot which of its games this is, without giving away the player's private id.
      seat: createHash('sha256').update(id).digest('hex'),
      view: {
        ...view,
        game: {...view.game, name: '', spectatorId: undefined},
        players: view.players.map((p) => ({...p, name: p.color})),
        thisPlayer: {...view.thisPlayer, name: view.thisPlayer.color},
      },
      log: player.game.gameLog.filter((message) => message.playerId === undefined),
      refused: refused.map((r) => r.message),
    };
  }
}
