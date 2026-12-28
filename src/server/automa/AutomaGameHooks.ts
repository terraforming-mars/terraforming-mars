import {IPlayer} from '@/server/IPlayer';
import {MarsBot} from '@/server/automa/MarsBot';
import {SerializedMarsBot} from '@/server/automa/SerializedMarsBot';

/**
 * The hooks that let MarsBot into the `Game` lifecycle.
 *
 * `Game` holds them as `automaHooks`, which is undefined in a game without MarsBot. A hook that can
 * decline returns whether it handled the call.
 */
export class AutomaGameHooks {
  constructor(public readonly marsBot: MarsBot) {}

  // ---- Turn flow ----

  /** Takes MarsBot's turn when `player` is MarsBot. Returns false when it is the human. */
  public handleStartActions(player: IPlayer): boolean {
    if (!player.isMarsBot) {
      return false;
    }
    this.marsBot.takeTurn();
    return true;
  }

  /**
   * Gets the player who starts the action phase.
   *
   * The human goes first in generation 1, and the first turn then alternates (rulebook A, p.4).
   */
  public getFirstPlayerForActionPhase(): IPlayer {
    return this.marsBot.game.generation % 2 === 0 ? this.marsBot.player : this.marsBot.humanPlayer;
  }

  // ---- Phases ----

  /** Runs MarsBot's research phase, from generation 2 on. */
  public handleResearchPhase(): void {
    this.marsBot.actionDeck.buildResearchDeck();
  }

  // ---- Save ----

  public serialize(): SerializedMarsBot {
    return this.marsBot.serialize();
  }
}
