import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {Space} from '@/server/boards/Space';
import {MarsBot} from '@/server/automa/MarsBot';

/**
 * The hooks that let MarsBot into the `Game` lifecycle.
 *
 * A hook that can decline returns whether it handled the call.
 */
export class AutomaGameHooks {
  constructor(private readonly marsBot: MarsBot) {}

  private get game(): IGame {
    return this.marsBot.game;
  }

  // ---- Turn flow ----

  /** Takes MarsBot's turn when `player` is MarsBot. Returns false when it is the human. */
  public handleStartActions(player: IPlayer): boolean {
    if (!player.isMarsBot) {
      return false;
    }
    this.marsBot.takeTurn();
    return true;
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
   * Government Intervention pays no M€ from bonuses.
   */
  public handleVenusCardBonus(): void {
    if (!this.marsBot.bonusMcBlocked) {
      this.marsBot.gainMc(2);
      this.marsBot.game.log('${0} gains 2:r:mc: (card bonus)', (b) => b.player(this.marsBot.player));
    } else {
      this.marsBot.game.log('${0} gains no M€ for the card bonus (Government Intervention)', (b) => b.player(this.marsBot.player));
    }
  }

  /** Pays MarsBot 2 M€ instead of the heat production of the temperature bonus. */
  public handleTemperatureHeatBonus(): void {
    this.marsBot.gainMc(2);
    this.game.log('${0} gains 2:r:mc: (temperature heat bonus)', (b) => b.player(this.marsBot.player));
  }

  /** Takes a Failed Action when MarsBot's oxygen bonus has no temperature left to raise (rulebook A, p.6). */
  public handleUnresolvableTerraformingBonus(): void {
    this.game.log('${0} cannot resolve the terraforming bonus, Failed Action', (b) => b.player(this.marsBot.player));
    this.marsBot.turnResolver.failedAction();
  }

  // ---- Tiles ----

  /** Resolves a hex whose bonus costs M€, after MarsBot placed a tile on it. */
  public handleTilePlaced(space: Space): void {
    this.marsBot.tilePlacer.resolveSpecialHex(space);
  }

  /**
   * Places MarsBot's final greeneries.
   *
   * What they give the human, as with Philares, is resolved before the next player is asked.
   */
  public handleFinalGreenery(): void {
    this.marsBot.placeFinalGreeneries();
    this.game.drainQueue(() => this.game.playerIsDoneWithGame(this.marsBot.player));
  }

  // ---- Game end ----

  /** True once Mars is terraformed or the generation limit is reached. */
  public isGameOver(): boolean {
    return this.marsBot.isInstantWin() || this.game.marsIsTerraformed();
  }

  /** Records MarsBot's VP at the end of a generation, for the end-game chart. */
  public updateVPForGeneration(): void {
    this.marsBot.player.victoryPointsByGeneration.push(this.marsBot.getVictoryPoints().total);
  }

  // ---- Cards ----

  /** Pays 2 M€ for a St. Joseph cathedral on MarsBot's city to advance its least advanced track, when it can. */
  public handleCathedral(): void {
    if (this.marsBot.megacredits < 2) {
      this.game.log('${0} cannot afford 2:r:mc: (${1})', (b) => b.player(this.marsBot.player).cardName(CardName.ST_JOSEPH_OF_CUPERTINO_MISSION));
      return;
    }
    this.marsBot.loseMc(2);
    this.game.log('${0} pays 2:r:mc: and advances its least advanced track (${1})', (b) => b.player(this.marsBot.player).cardName(CardName.ST_JOSEPH_OF_CUPERTINO_MISSION));
    this.marsBot.advanceTrack(this.marsBot.marsBotBoard.getLeastAdvancedTrackIndex());
  }

  /** Pays MarsBot 1 M€ instead of the card Sponsored Academies deals it. */
  public handleSponsoredAcademies(): void {
    this.marsBot.gainMc(1);
    this.game.log('${0} gains 1:r:mc: (${1})', (b) => b.player(this.marsBot.player).cardName(CardName.SPONSORED_ACADEMIES));
  }

  /**
   * Lowers `player`'s Galilean Waystation production to count half of MarsBot's Jovian track position, rounded down.
   *
   * The card itself counts the whole position, as it does an opponent's Jovian tags.
   */
  public adjustGalileanWaystation(player: IPlayer): void {
    const excess = Math.ceil(this.marsBot.marsBotBoard.trackPosition(Tag.JOVIAN) / 2);
    player.production.add(Resource.MEGACREDITS, -excess, {log: true});
  }
}
