import {CardResource} from '@/common/CardResource';
import {Resource} from '@/common/Resource';
import {ColonyName} from '@/common/colonies/ColonyName';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {Space} from '@/server/boards/Space';
import {MarsBot} from '@/server/automa/MarsBot';
import {Source} from '@/server/deferredActions/RemoveResourcesFromCard';
import {SelectOption} from '@/server/inputs/SelectOption';
import {message} from '@/server/logs/MessageBuilder';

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

  // ---- Card resource removal ----

  /** True when a card resource can be taken from MarsBot's M€ supply or colony storage. */
  public hasRemoveResourceTarget(source: Source, resourceType?: CardResource): boolean {
    if (source === 'self') {
      return false;
    }
    const storage = this.storageHolding(resourceType);
    return this.marsBot.megacredits > 0 || (storage !== undefined && this.marsBot.shippingBoard.get(storage) > 0);
  }

  /**
   * The ways for `player` to remove `count` card resources from MarsBot, calling `cb` after the one picked.
   *
   * One takes from its M€ supply and one from the colony storage area holding `resourceType`, never both; removing
   * again may mix them (BGG 3599965). Empty when `hasRemoveResourceTarget` is false.
   */
  public getRemoveResourceOptions(player: IPlayer, count: number, source: Source, cb: () => void, resourceType?: CardResource): Array<SelectOption> {
    const options: Array<SelectOption> = [];
    if (!this.hasRemoveResourceTarget(source, resourceType)) {
      return options;
    }
    if (this.marsBot.megacredits > 0) {
      const amount = Math.min(count, this.marsBot.megacredits);
      options.push(new SelectOption(message('Remove ${0} ${1} from ${2}', (b) => b.number(amount).string('M€').player(this.marsBot.player)))
        .andThen(() => {
          const lost = this.marsBot.loseMc(count);
          this.marsBot.game.log('${0} lost ${1} ${2} because of ${3}',
            (b) => b.player(this.marsBot.player).number(lost).resource(Resource.MEGACREDITS).player(player));
          cb();
          return undefined;
        }));
    }
    const storage = this.storageHolding(resourceType);
    if (resourceType !== undefined && storage !== undefined && this.marsBot.shippingBoard.get(storage) > 0) {
      const amount = Math.min(count, this.marsBot.shippingBoard.get(storage));
      options.push(new SelectOption(message('Remove ${0} ${1} from MarsBot\'s ${2} colony storage',
        (b) => b.number(amount).string(resourceType).string(storage)))
        .andThen(() => {
          const removed = Math.min(count, this.marsBot.shippingBoard.get(storage));
          this.marsBot.shippingBoard.spend(storage, removed);
          this.marsBot.game.log('${0} lost ${1} ${2} from its ${3} colony storage because of ${4}',
            (b) => b.player(this.marsBot.player).number(removed).cardResource(resourceType).string(storage).player(player));
          cb();
          return undefined;
        }));
    }
    return options;
  }

  /** The colony storage area that holds `resourceType`: Enceladus microbes, Miranda animals (rulebook C, p.5). */
  private storageHolding(resourceType: CardResource | undefined): ColonyName | undefined {
    switch (resourceType) {
    case CardResource.MICROBE:
      return ColonyName.ENCELADUS;
    case CardResource.ANIMAL:
      return ColonyName.MIRANDA;
    default:
      return undefined;
    }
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
}
