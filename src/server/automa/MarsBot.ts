import {BonusCardName} from '@/common/automa/BonusCardName';
import {FAILED_ACTION_MC, TrackDefinition, getAutomaMaxGeneration} from '@/common/automa/AutomaTypes';
import {GlobalParameter} from '@/common/GlobalParameter';
import {SpaceId} from '@/common/Types';
import {TileType} from '@/common/TileType';
import {Tag} from '@/common/cards/Tag';
import {ColonyName} from '@/common/colonies/ColonyName';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';
import {definedOrThrow, inplaceRemove, toName} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {LogHelper} from '@/server/LogHelper';
import {SerializedAutomaState} from '@/server/SerializedGame';
import {IAward} from '@/server/awards/IAward';
import {Space} from '@/server/boards/Space';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {cardsFromJSON} from '@/server/createCard';
import {calculateVictoryPoints} from '@/server/game/calculateVictoryPoints';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBotActionDeck} from '@/server/automa/MarsBotActionDeck';
import {MarsBotBoard} from '@/server/automa/MarsBotBoard';
import {MarsBotBonusDeck} from '@/server/automa/MarsBotBonusDeck';
import {MarsBotMilestoneAwardEval} from '@/server/automa/MarsBotMilestoneAwardEval';
import {MarsBotTilePlacer} from '@/server/automa/MarsBotTilePlacer';
import {MarsBotTurnResolver} from '@/server/automa/MarsBotTurnResolver';
import {MarsBotBonusCards} from '@/server/automa/bonusCards/MarsBotBonusCards';
import {MarsBotColonyPlacer} from '@/server/automa/colonies/MarsBotColonyPlacer';
import {MarsBotShippingBoard} from '@/server/automa/colonies/MarsBotShippingBoard';
import {MarsBotTrader} from '@/server/automa/colonies/MarsBotTrader';

/**
 * The MarsBot opponent: its board, its M€ and floaters, and its bonus and action decks.
 *
 * It is not a `Player`. It drives the `Player` that owns its tiles and holds its TR from outside.
 * Nothing creates it yet: the game's hooks into it and the client model come later.
 */
export class MarsBot implements IMarsBot {
  public readonly player: IPlayer;
  public readonly humanPlayer: IPlayer;
  public readonly marsBotBoard: MarsBotBoard;
  public bonusDeck: MarsBotBonusDeck;
  public actionDeck: MarsBotActionDeck;
  /** Where the bot's colonies and trades store their resources, and its floaters without Venus Next (rulebook C, p.5). */
  public readonly shippingBoard: MarsBotShippingBoard = new MarsBotShippingBoard(this);
  private readonly milestoneAwardEval: MarsBotMilestoneAwardEval = new MarsBotMilestoneAwardEval(this);
  private readonly tilePlacer: MarsBotTilePlacer = new MarsBotTilePlacer(this);
  private readonly turnResolver: MarsBotTurnResolver = new MarsBotTurnResolver(this, this.tilePlacer);
  public readonly colonyPlacer: MarsBotColonyPlacer = new MarsBotColonyPlacer(this);
  private readonly trader: MarsBotTrader = new MarsBotTrader(this);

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

  constructor(
    public readonly game: IGame,
    boardData: ReadonlyArray<TrackDefinition>,
    /** True when a save is loaded: `restoreState` fills the bonus deck, so it starts empty. */
    restoring: boolean = false,
  ) {
    this.player = definedOrThrow(game.marsBotPlayer);
    this.humanPlayer = game.players[0];
    this.marsBotBoard = new MarsBotBoard(boardData);
    this.bonusDeck = restoring ? new MarsBotBonusDeck([], [], game.rng) : MarsBotBonusDeck.create(game.rng, {
      venus: game.gameOptions.expansions.venus,
      colonies: game.gameOptions.expansions.colonies,
      boardName: game.gameOptions.boardName,
      modularMA: game.gameOptions.modularMA,
    });
    this.actionDeck = new MarsBotActionDeck(this);
  }

  /** Plays the bot's next action deck card, or passes when the deck is empty, and ends its turn. */
  public takeTurn(): void {
    if (this.actionDeck.cards.length === 0) {
      this.game.playerHasPassed(this.player);
      this.game.log('${0} passed', (b) => b.player(this.player));
    } else {
      this.actionDeck.playTopCard();
    }
    this.game.playerIsFinishedTakingActions();
  }

  /**
   * Places the bot's final greeneries, one for each track whose next space is a greenery.
   *
   * The track moves onto that space. With no legal space for the tile it stays, and the bot takes a
   * Failed Action (rulebook A p.8, BGG 3404826).
   */
  public placeFinalGreeneries(): void {
    for (const track of this.marsBotBoard.tracks) {
      if (track.peek() !== 'greenery') {
        continue;
      }
      const name = track.definition.tags[0];
      const space = this.tilePlacer.findGreenerySpace();
      if (space === undefined) {
        this.game.log('MarsBot: no space for a final greenery (${0} track)', (b) => b.string(name));
        this.turnResolver.failedAction();
        continue;
      }
      // A final greenery raises neither the oxygen nor the TR.
      this.game.addGreenery(this.player, space, false);
      this.gainMc(this.tilePlacer.getTotalPlacementMC(space));
      track.advance();
      this.game.log('MarsBot places final greenery (${0} track)', (b) => b.string(name));
    }
  }

  public getVictoryPoints(): VictoryPointsBreakdown {
    return calculateVictoryPoints(this.player, this);
  }

  /** True once the game reaches its generation limit, 20 or 18 with Prelude, which wins it for the bot. */
  public isInstantWin(): boolean {
    return this.game.generation >= getAutomaMaxGeneration(this.game.gameOptions.expansions.prelude);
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

  public advanceTrack(trackIndex: number): void {
    this.turnResolver.advanceTrack(trackIndex);
  }

  public maybeAdvanceTrack(trackIndex: number): void {
    if (!this.marsBotBoard.tracks[trackIndex].canAdvance()) {
      this.game.log('MarsBot: track ${0} at max, no effect', (b) => b.number(trackIndex + 1));
      return;
    }
    this.advanceTrack(trackIndex);
  }

  public advanceTrackOfTag(tag: Tag): boolean {
    return this.turnResolver.advanceTrackOfTag(tag);
  }

  public onTagAdvance(tag: Tag): void {
    this.turnResolver.notifyTagAdvance(tag);
  }

  public resolveProjectCard(card: IProjectCard): void {
    this.playProjectCard(card, false);
  }

  public maybeDrawAndResolveProjectCard(): void {
    this.maybeDrawAndPlayProjectCard(false);
  }

  public maybeDrawAndResolveProjectCardFirstTagOnly(): void {
    this.maybeDrawAndPlayProjectCard(true);
  }

  private maybeDrawAndPlayProjectCard(firstTagOnly: boolean): void {
    if (this.game.isDoneWithFinalProduction()) {
      return;
    }
    const card = this.game.projectDeck.draw(this.game);
    if (card === undefined) {
      return;
    }
    this.playProjectCard(card, firstTagOnly);
  }

  /**
   * Puts `card` on the bot's played pile and resolves it, only its first tag with `firstTagOnly`.
   *
   * A resolved project card goes to the played pile (rulebook A, p.5), not the project discard pile,
   * so it can't be drawn again.
   */
  private playProjectCard(card: IProjectCard, firstTagOnly: boolean): void {
    this.playedProjectCards.push(card);
    this.turnResolver.resolveProjectCard(card, firstTagOnly);
  }

  public removePlayedProjectCard(card: IProjectCard): void {
    inplaceRemove(this.playedProjectCards, card);
  }

  public placeOcean(): void {
    this.turnResolver.placeOcean();
  }

  public placeCity(): void {
    this.turnResolver.placeCity();
  }

  public placeGreenery(): void {
    this.turnResolver.placeGreenery();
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
      return;
    }
    const card = this.bonusDeck.draw(this.game);
    if (card === undefined) {
      return;
    }
    this.actionDeck.playCard(card);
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
    if (this.actionDeck.addBonusCard(bonusCardName)) {
      this.game.log('MarsBot: ${0} added to action deck', (b) => b.bonusCardName(bonusCardName));
    }
  }

  public removeBonusCard(bonusCardName: BonusCardName): void {
    this.actionDeck.removeBonusCard(bonusCardName);
  }

  public maybeDiscardProjectCardWithFewestTags(): void {
    this.actionDeck.maybeDiscardProjectCardWithFewestTags();
  }

  public maybeClaimMilestone(): boolean {
    return this.milestoneAwardEval.maybeClaimMilestone();
  }

  public maybeFundAward(): boolean {
    return this.milestoneAwardEval.maybeFundAward();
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

  /** Returns 0: the bot has no corp yet. */
  public corpVictoryPoints(): number {
    return 0;
  }

  /** Does nothing: the bot has no corp yet. */
  public notifyTagResolved(_tag: Tag): void {}

  /** Does nothing: the bot has no corp yet. */
  public notifyProjectCardResolved(_card: IProjectCard): void {}

  /** Returns false: no cubes sit on the bot's tracks yet. */
  public triggerTrackCube(_trackIndex: number, _position: number): boolean {
    return false;
  }

  /** Does nothing: the bot has no corp yet. */
  public notifyTrackSpaceResolved(_trackIndex: number, _position: number): void {}

  /** Does nothing: the bot has no corp yet. */
  public notifyFailedAction(): void {}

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

  public breakTie<T>(options: ReadonlyArray<T>): T {
    if (!this.game.projectDeck.canDraw(1)) {
      return options[this.game.rng.nextInt(options.length)];
    }
    const cost = this.game.discardForCost(1);
    return options[(cost - 1 + options.length) % options.length];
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

  public maybeTrade(bonusCardName: BonusCardName): void {
    this.trader.maybeTrade(bonusCardName);
  }

  public getCorpState(key: string): number {
    return this.corpSpecificState.get(key) ?? 0;
  }

  public setCorpState(key: string, value: number): void {
    this.corpSpecificState.set(key, value);
  }

  public serialize(): SerializedAutomaState {
    const state: SerializedAutomaState = {
      trackPositions: this.marsBotBoard.tracks.map((track) => track.position),
      trackRegressedPositions: this.marsBotBoard.tracks.map((track) => Array.from(track.regressedPositions)),
      megacredits: this.megacredits,
      ...this.actionDeck.serialize(),
      bonusDeck: this.bonusDeck.serialize(),
      playedProjectCardNames: this.playedProjectCards.map(toName),
      terraformRating: this.player.terraformRating,
      globalParameterSteps: {...this.player.globalParameterSteps},
    };
    if (this.corpSpecificState.size > 0) {
      state.corpSpecificState = Object.fromEntries(this.corpSpecificState);
    }
    if (this.floaters > 0) {
      state.floaters = this.floaters;
    }
    if (this.player.colonies.getFleetSize() > 1) {
      state.hasSecondTradeFleet = true;
    }
    if (this.markerSpaceIds.length > 0) {
      state.markerSpaceIds = [...this.markerSpaceIds];
    }
    if (this.neuralInstanceSpace !== undefined) {
      state.neuralInstanceSpaceId = this.neuralInstanceSpace.id;
    }
    if (this.shippingBoard.storage.size > 0) {
      state.shippingBoard = this.shippingBoard.serialize();
    }
    if (this.temperatureRaises > 0) {
      state.temperatureRaises = this.temperatureRaises;
    }
    return state;
  }

  /** Restores the bot, and what its player holds: a load recreates that player instead of deserializing it. */
  public restoreState(state: SerializedAutomaState): void {
    this.marsBotBoard.tracks.forEach((track, index) => {
      track.position = state.trackPositions[index];
      track.regressedPositions = new Set(state.trackRegressedPositions[index]);
    });
    this.megacredits = state.megacredits;
    this.actionDeck = MarsBotActionDeck.deserialize(state, this);
    this.bonusDeck = MarsBotBonusDeck.deserialize(state.bonusDeck, this.game.rng);
    this.playedProjectCards = cardsFromJSON(state.playedProjectCardNames);
    this.player.setTerraformRating(state.terraformRating);
    Object.assign(this.player.globalParameterSteps, state.globalParameterSteps);
    this.corpSpecificState = new Map(Object.entries(state.corpSpecificState ?? {}));
    this.floaters = state.floaters ?? 0;
    this.player.colonies.setFleetSize(state.hasSecondTradeFleet === true ? 2 : 1);
    this.markerSpaceIds = [...state.markerSpaceIds ?? []];
    this.neuralInstanceSpace = this.game.board.spaces.find((space) => space.id === state.neuralInstanceSpaceId);
    this.shippingBoard.restoreState(state.shippingBoard ?? {});
    this.temperatureRaises = state.temperatureRaises ?? 0;
  }
}
