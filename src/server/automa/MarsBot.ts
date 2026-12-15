import {BonusCardName} from '@/common/automa/BonusCardName';
import {FAILED_ACTION_MC, TrackDefinition} from '@/common/automa/AutomaTypes';
import {GlobalParameter} from '@/common/GlobalParameter';
import {SpaceId} from '@/common/Types';
import {TileType} from '@/common/TileType';
import {Tag} from '@/common/cards/Tag';
import {ColonyName} from '@/common/colonies/ColonyName';
import {definedOrThrow, inplaceRemove} from '@/common/utils/utils';
import {Random} from '@/common/utils/Random';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {LogHelper} from '@/server/LogHelper';
import {IAward} from '@/server/awards/IAward';
import {Space} from '@/server/boards/Space';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotActionDeck} from '@/server/automa/MarsBotActionDeck';
import {MarsBotBoard} from '@/server/automa/MarsBotBoard';
import {MarsBotBonusDeck} from '@/server/automa/MarsBotBonusDeck';
import {MarsBotTilePlacer} from '@/server/automa/MarsBotTilePlacer';
import {MarsBotBonusCards} from '@/server/automa/bonusCards/MarsBotBonusCards';
import {MarsBotColonyPlacer} from '@/server/automa/colonies/MarsBotColonyPlacer';
import {MarsBotShippingBoard} from '@/server/automa/colonies/MarsBotShippingBoard';

/**
 * The MarsBot opponent: its board, its M€ and floaters, and its bonus and action decks.
 *
 * It is not a `Player`. It drives the `Player` that owns its tiles and holds its TR from outside.
 * Nothing creates it yet: the turn loop, the game's hooks into it, save and restore, and the
 * client model come later. Members whose logic is still in review throw.
 */
export class MarsBot implements IMarsBot {
  public readonly player: IPlayer;
  public readonly humanPlayer: IPlayer;
  public readonly marsBotBoard: MarsBotBoard;
  public readonly bonusDeck: MarsBotBonusDeck;
  public readonly actionDeck: MarsBotActionDeck;
  /** Where the bot's colonies and trades store their resources, and its floaters without Venus Next (rulebook C, p.5). */
  public readonly shippingBoard: MarsBotShippingBoard = new MarsBotShippingBoard(this);
  private readonly tilePlacer: MarsBotTilePlacer = new MarsBotTilePlacer(this);
  public readonly colonyPlacer: MarsBotColonyPlacer = new MarsBotColonyPlacer(this);

  public megacredits: number = 0;
  public readonly failedActionMc: number = FAILED_ACTION_MC;
  public mcKeptThroughIntervention: number | undefined = undefined;
  public bonusMcBlocked: boolean = false;
  public floaters: number = 0;
  public playedProjectCards: Array<IProjectCard> = [];
  public temperatureRaises: number = 0;
  /** The space holding the bot's Neural Instance tile. Undefined until it places one. */
  public neuralInstanceSpace: Space | undefined = undefined;
  /** Spaces holding one of the bot's player markers and no tile yet. */
  public markerSpaceIds: Array<SpaceId> = [];
  public corpSpecificState: Map<string, number> = new Map();
  /** True once the bot has unlocked its 2nd Trade Fleet (Colonies, rulebook C, p.6). */
  public hasSecondTradeFleet: boolean = false;

  constructor(
    public readonly game: IGame,
    boardData: ReadonlyArray<TrackDefinition>,
    random: Random,
  ) {
    this.player = definedOrThrow(game.marsBotPlayer);
    this.humanPlayer = game.players[0];
    this.marsBotBoard = new MarsBotBoard(boardData);
    this.bonusDeck = MarsBotBonusDeck.create(random, {
      venus: game.gameOptions.expansions.venus,
      colonies: game.gameOptions.expansions.colonies,
      boardName: game.gameOptions.boardName,
      modularMA: game.gameOptions.modularMA,
    });
    this.actionDeck = new MarsBotActionDeck(this, random);
  }

  public get destroyedBonusCards(): number {
    return this.actionDeck.destroyedBonusCards;
  }

  /** Returns undefined: the bot has no corp yet. */
  public get actionDeckBonusCard(): BonusCardName | undefined {
    return undefined;
  }

  /** Returns false: the bot has no corp yet. */
  public get replacesPartyPolitics(): boolean {
    return false;
  }

  public gainMc(amount: number): void {
    if (amount > 0) {
      this.megacredits += amount;
    }
  }

  public loseMc(amount: number): number {
    const lost = Math.min(amount, this.megacredits);
    this.megacredits -= lost;
    return lost;
  }

  public raiseTR(steps: number): void {
    if (steps > 0) {
      this.player.increaseTerraformRating(steps);
    } else if (steps < 0) {
      this.player.decreaseTerraformRating(-steps);
    }
  }

  public addFloaters(count: number): void {
    if (this.usesTitanStorageForFloaters()) {
      this.shippingBoard.add(ColonyName.TITAN, count);
    } else {
      this.floaters += count;
    }
  }

  public spendFloaters(count: number): void {
    const titan = this.usesTitanStorageForFloaters();
    const stored = titan ? this.shippingBoard.get(ColonyName.TITAN) : this.floaters;
    if (count > stored) {
      throw new Error(`MarsBot spends ${count} floaters but has ${stored}`);
    }
    if (titan) {
      this.shippingBoard.storage.set(ColonyName.TITAN, stored - count);
    } else {
      this.floaters -= count;
    }
  }

  /** True when the bot keeps its floaters in the Titan storage area: Colonies without Venus Next (rulebook C, p.4-5). */
  private usesTitanStorageForFloaters(): boolean {
    const expansions = this.game.gameOptions.expansions;
    return expansions.colonies && !expansions.venus;
  }

  public advanceTrack(_trackIndex: number): void {
    throw new Error('TODO(ignac8): advance a track and resolve its icon, in #8754');
  }

  public maybeAdvanceTrack(trackIndex: number): void {
    if (!this.marsBotBoard.tracks[trackIndex].canAdvance()) {
      this.game.log('MarsBot: track ${0} at max, no effect', (b) => b.number(trackIndex + 1));
      return;
    }
    this.advanceTrack(trackIndex);
  }

  public advanceTrackOfTag(): boolean {
    throw new Error('TODO(ignac8): advance the track that carries a tag, in #8754');
  }

  public onTagAdvance(): void {
    throw new Error('TODO(ignac8): tell the cards of the player about a tag advance, in #8754');
  }

  public resolveProjectCard(): void {
    throw new Error('TODO(ignac8): resolve a project card, in #8754');
  }

  public maybeDrawAndResolveProjectCard(): void {
    throw new Error('TODO(ignac8): resolve a project card, in #8754');
  }

  public maybeDrawAndResolveProjectCardFirstTagOnly(): void {
    throw new Error('TODO(ignac8): resolve a project card, in #8754');
  }

  public removePlayedProjectCard(card: IProjectCard): void {
    inplaceRemove(this.playedProjectCards, card);
  }

  public placeOcean(): void {
    throw new Error('TODO(ignac8): place an ocean for a track icon, in #8754');
  }

  public placeCity(): void {
    throw new Error('TODO(ignac8): place a city for a track icon, in #8754');
  }

  public placeGreenery(): void {
    throw new Error('TODO(ignac8): place a greenery for a track icon, in #8754');
  }

  public placeNeuralInstance(space: Space): void {
    this.game.simpleAddTile(this.player, space, {tileType: TileType.NEURAL_INSTANCE});
    this.gainMc(this.tilePlacer.getTotalPlacementMC(space));
    this.neuralInstanceSpace = space;
  }

  public placeMarker(space: Space): void {
    space.player = this.player;
    this.markerSpaceIds.push(space.id);
    LogHelper.logBoardTileAction(this.player, space, 'player marker');
  }

  public removeMarker(space: Space): boolean {
    return inplaceRemove(this.markerSpaceIds, space.id);
  }

  public maybeDrawAndResolveBonusCard(): void {
    if (this.game.isDoneWithFinalProduction()) {
      this.game.log('MarsBot: the game has ended, it draws no card');
      return;
    }
    const card = this.bonusDeck.draw(this.game);
    if (card === undefined) {
      return;
    }
    this.actionDeck.playBonusCard(card);
  }

  public resolveBonusCard(bonusCardName: BonusCardName): void {
    const card = MarsBotBonusCards.create(bonusCardName);
    this.game.log('MarsBot resolves bonus card: ${0}', (b) => b.bonusCardName(card.name));
    card.resolve(this);
  }

  public addBonusCardToBonusDeck(bonusCardName: BonusCardName): void {
    this.actionDeck.addBonusCardToBonusDeck(bonusCardName);
  }

  public addBonusCardToBottomOfBonusDeck(bonusCardName: BonusCardName): void {
    this.actionDeck.addBonusCardToBottomOfBonusDeck(bonusCardName);
  }

  public addProjectCardsToBonusDeck(tag: Tag, count: number): void {
    this.actionDeck.addProjectCardsToBonusDeck(tag, count);
  }

  public maybeMoveBonusCardToActionDeck(): void {
    this.actionDeck.maybeMoveBonusCardToActionDeck();
  }

  public returnSetupBonusCardToBonusDeck(): void {
    this.actionDeck.returnSetupBonusCardToBonusDeck();
  }

  public drawProjectCardsToActionDeck(count: number): void {
    this.actionDeck.drawProjectCards(count);
  }

  public addBonusCardToActionDeck(bonusCardName: BonusCardName): void {
    const card = this.actionDeck.addBonusCard(bonusCardName);
    if (card !== undefined) {
      this.game.log('MarsBot: ${0} added to action deck', (b) => b.bonusCardName(card.name));
    }
  }

  public removeBonusCard(bonusCardName: BonusCardName): void {
    this.actionDeck.removeBonusCard(bonusCardName);
  }

  public maybeDiscardProjectCardWithFewestTags(): void {
    this.actionDeck.maybeDiscardProjectCardWithFewestTags();
  }

  public maybeClaimMilestone(): boolean {
    throw new Error('TODO(ignac8): choose a milestone to claim, in #8755');
  }

  public maybeFundAward(): boolean {
    throw new Error('TODO(ignac8): choose an award to fund, in #8755');
  }

  public awardValue(award: IAward): number {
    return award.marsBotScore?.(this) ?? award.getScore(this.player);
  }

  /** Raises the temperature `steps` times. Pristar's cube cancels only the first, as the steps resolve one at a time (BGG 3431297, 3432237). */
  public raiseTemperature(steps: 1 | 2): void {
    if (this.game.getTemperature() >= this.game.max.temperature) {
      return;
    }
    const taken = this.interceptsParameterRaise(GlobalParameter.TEMPERATURE) ? steps - 1 : steps;
    if (taken === 0) {
      return;
    }
    const before = this.game.getTemperature();
    this.game.increaseTemperature(this.player, taken as 1 | 2);
    const raised = (this.game.getTemperature() - before) / 2;
    this.temperatureRaises += raised;
    this.game.log('MarsBot raises temperature ${0} step(s)', (b) => b.number(raised));
  }

  /** Returns false: the bot has no corp yet. */
  public interceptsParameterRaise(_parameter: GlobalParameter): boolean {
    return false;
  }

  public advanceFurthestParameter(bonusCardName: BonusCardName, allowCorpIntercept: boolean = true): boolean {
    const game = this.game;
    const intercepts = (parameter: GlobalParameter) => allowCorpIntercept && this.interceptsParameterRaise(parameter);
    const parameters: Array<{message: string, remaining: number, raise: () => boolean}> = [
      {message: 'MarsBot (${0}): raises the oxygen, furthest from completion', remaining: game.max.oxygen - game.getOxygenLevel(), raise: () => {
        if (game.getOxygenLevel() >= game.max.oxygen) {
          return false;
        }
        if (!intercepts(GlobalParameter.OXYGEN)) {
          game.increaseOxygenLevel(this.player, 1);
        }
        return true;
      }},
      {message: 'MarsBot (${0}): places an ocean, furthest from completion', remaining: game.max.oceans - game.board.getOceanSpaces().length, raise: () => {
        const space = game.canAddOcean() ? this.tilePlacer.findOceanSpace() : undefined;
        if (space === undefined) {
          return false;
        }
        if (!intercepts(GlobalParameter.OCEANS)) {
          game.addOcean(this.player, space);
          this.gainMc(this.tilePlacer.getTotalPlacementMC(space));
        }
        return true;
      }},
      {message: 'MarsBot (${0}): raises the temperature, furthest from completion', remaining: (game.max.temperature - game.getTemperature()) / 2, raise: () => {
        if (game.getTemperature() >= game.max.temperature) {
          return false;
        }
        if (!intercepts(GlobalParameter.TEMPERATURE)) {
          game.increaseTemperature(this.player, 1);
        }
        return true;
      }},
    ];
    // Most steps remaining first. The sort is stable, so a tie keeps the order above.
    parameters.sort((first, second) => second.remaining - first.remaining);
    for (const parameter of parameters) {
      if (parameter.raise()) {
        game.log(parameter.message, (b) => b.bonusCardName(bonusCardName));
        return true;
      }
    }
    return false;
  }

  public maybePlaceGreenery(filter?: (space: Space) => boolean): boolean {
    const space = this.tilePlacer.findGreenerySpace(filter);
    if (space === undefined) {
      return false;
    }
    const raiseOxygen = this.game.getOxygenLevel() >= this.game.max.oxygen || !this.interceptsParameterRaise(GlobalParameter.OXYGEN);
    this.game.addGreenery(this.player, space, raiseOxygen);
    this.gainMc(this.tilePlacer.getTotalPlacementMC(space));
    return true;
  }

  public withoutTRGain(action: () => void): void {
    const trBefore = this.player.terraformRating;
    action();
    const trGained = this.player.terraformRating - trBefore;
    if (trGained > 0) {
      this.player.decreaseTerraformRating(trGained);
      this.game.log('MarsBot (${0}): returns ${1} TR', (b) => b.bonusCardName(BonusCardName.GOVERNMENT_INTERVENTION).number(trGained));
    }
  }

  public withoutTRorMcGain(action: () => void): void {
    const mcBefore = this.megacredits;
    this.mcKeptThroughIntervention = 0;
    this.withoutTRGain(action);
    const kept = this.mcKeptThroughIntervention ?? 0;
    this.mcKeptThroughIntervention = undefined;
    const returned = this.megacredits - (mcBefore + kept);
    if (returned > 0) {
      this.megacredits = mcBefore + kept;
      this.game.log('MarsBot (${0}): returns ${1}:r:mc:', (b) => b.bonusCardName(BonusCardName.GOVERNMENT_INTERVENTION).number(returned));
    }
  }

  public maybePlaceRandomColony(): boolean {
    const colony = this.colonyPlacer.selectColony();
    if (colony === undefined) {
      return false;
    }
    this.colonyPlacer.place(colony);
    return true;
  }

  public canPlaceColony(): boolean {
    return this.player.colonies.getPlayableColonies().length > 0;
  }

  /** Does nothing: the bot has no corp yet. */
  public notifyColonyPlaced(): void {
  }

  public maybeTrade(): void {
    throw new Error('TODO(ignac8): trade with a colony, in #8753');
  }

  public getCorpState(key: string): number {
    return this.corpSpecificState.get(key) ?? 0;
  }

  public setCorpState(key: string, value: number): void {
    this.corpSpecificState.set(key, value);
  }
}
