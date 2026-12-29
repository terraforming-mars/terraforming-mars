import {IPlayer} from '@/server/IPlayer';
import {MarsBot} from '@/server/automa/MarsBot';

/**
 * The hooks that let MarsBot into the `Game` lifecycle.
 *
 * A hook that can decline returns whether it handled the call.
 */
export class AutomaGameHooks {
  constructor(private readonly marsBot: MarsBot) {}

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
    this.handleFloaterExtraCard();
  }

  /**
   * Whether MarsBot can spend floaters for an extra card.
   *
   * It needs 5 floaters, and Hoverlord unavailable: not in the game, or no longer claimable (rulebook C, p.2).
   */
  private canSpendFloatersForExtraCard(): boolean {
    if (this.marsBot.floaters < 5) {
      return false;
    }
    const game = this.marsBot.game;
    const hoverlord = game.milestones.find((milestone) => milestone.name === 'Hoverlord');
    return hoverlord === undefined || game.allMilestonesClaimed() || game.milestoneClaimed(hoverlord);
  }

  /** Spends 5 floaters for 1 extra card from the project deck, when MarsBot can. */
  private handleFloaterExtraCard(): void {
    if (!this.canSpendFloatersForExtraCard()) {
      return;
    }
    this.marsBot.spendFloaters(5);
    this.marsBot.drawProjectCardsToActionDeck(1);
    this.marsBot.game.log('${0} spends 5:cr:floater: for an extra card', (b) => b.player(this.marsBot.player));
  }

  // ---- Global parameter bonuses ----

  /**
   * Pays MarsBot 2 M€ instead of the card on the Venus track (BGG 3358342, 3424237, 3733436).
   *
   * Government Intervention pays no M€ from bonuses. Returns false when `player` is the human.
   */
  public handleVenusCardBonus(player: IPlayer): boolean {
    if (!player.isMarsBot) {
      return false;
    }
    if (!this.marsBot.bonusMcBlocked) {
      this.marsBot.gainMc(2);
      this.marsBot.game.log('${0} gains 2:r:mc: (card bonus)', (b) => b.player(this.marsBot.player));
    } else {
      this.marsBot.game.log('${0} gains no M€ for the card bonus (Government Intervention)', (b) => b.player(this.marsBot.player));
    }
    return true;
  }
}
