import {BonusCardName} from '@/common/automa/BonusCardName';
import {Difficulty, FAILED_ACTION_MC, FAILED_ACTION_MC_EASY, TrackDefinition, getAutomaMaxGeneration} from '@/common/automa/AutomaTypes';
import {GlobalParameter} from '@/common/GlobalParameter';
import {SpaceId} from '@/common/Types';
import {TileType} from '@/common/TileType';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {ColonyName} from '@/common/colonies/ColonyName';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';
import {MarsBotModel} from '@/common/models/MarsBotModel';
import {definedOrThrow, inplaceRemove, toName} from '@/common/utils/utils';
import {IGame} from '@/server/IGame';
import {IPlayer} from '@/server/IPlayer';
import {LogHelper} from '@/server/LogHelper';
import {IAward} from '@/server/awards/IAward';
import {IMilestone} from '@/server/milestones/IMilestone';
import {Space} from '@/server/boards/Space';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {cardsFromJSON} from '@/server/createCard';
import {calculateVictoryPoints} from '@/server/game/calculateVictoryPoints';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {AutomaGameHooks} from '@/server/automa/AutomaGameHooks';
import {MarsBotActionDeck} from '@/server/automa/MarsBotActionDeck';
import {MarsBotBoard} from '@/server/automa/MarsBotBoard';
import {MarsBotBonusDeck} from '@/server/automa/MarsBotBonusDeck';
import {MarsBotCorp} from '@/server/automa/MarsBotCorp';
import {MarsBotMilestoneAwardEval} from '@/server/automa/MarsBotMilestoneAwardEval';
import {MarsBotProduction} from '@/server/automa/MarsBotProduction';
import {MarsBotScoring} from '@/server/automa/MarsBotScoring';
import {MarsBotStock} from '@/server/automa/MarsBotStock';
import {MarsBotTilePlacer} from '@/server/automa/MarsBotTilePlacer';
import {MarsBotTurnResolver} from '@/server/automa/MarsBotTurnResolver';
import {MarsBotBonusCards} from '@/server/automa/bonusCards/MarsBotBonusCards';
import {MarsBotColonyPlacer} from '@/server/automa/colonies/MarsBotColonyPlacer';
import {SerializedMarsBot} from '@/server/automa/SerializedMarsBot';
import {MarsBotShippingBoard} from '@/server/automa/colonies/MarsBotShippingBoard';
import {MarsBotTrader} from '@/server/automa/colonies/MarsBotTrader';
import {MarsBotCorpResolver} from '@/server/automa/corps/MarsBotCorpResolver';
import {MarsBotCorps} from '@/server/automa/corps/MarsBotCorps';

/**
 * The MarsBot opponent: its board, its M€ and floaters, and its bonus and action decks.
 *
 * It is not a `Player`. It drives the `Player` that owns its tiles and holds its TR from outside.
 */
export class MarsBot implements IMarsBot {
  public readonly player: IPlayer;
  public readonly humanPlayer: IPlayer;
  public readonly marsBotBoard: MarsBotBoard;
  public actionDeck: MarsBotActionDeck;
  /** Where the bot's colonies and trades store their resources, and its floaters without Venus Next (rulebook C, p.5). */
  public shippingBoard: MarsBotShippingBoard = new MarsBotShippingBoard(this);
  private readonly milestoneAwardEval: MarsBotMilestoneAwardEval = new MarsBotMilestoneAwardEval(this);
  public readonly tilePlacer: MarsBotTilePlacer = new MarsBotTilePlacer(this);
  public readonly turnResolver: MarsBotTurnResolver = new MarsBotTurnResolver(this, this.tilePlacer);
  public readonly colonyPlacer: MarsBotColonyPlacer = new MarsBotColonyPlacer(this);
  private readonly trader: MarsBotTrader = new MarsBotTrader(this);
  /** Where the game calls MarsBot. */
  public readonly hooks: AutomaGameHooks = new AutomaGameHooks(this);

  public megacredits: number = 0;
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
  /** The last generation whose first turn the bot has started. 0 before its first. */
  public firstTurnCheckedGeneration: number = 0;

  /** MarsBot's corporation (rulebook B). Undefined until `setCorpAndSetup`. */
  public corp: MarsBotCorp | undefined = undefined;
  /** The corp's cubes the bot's tracks have reached, by `MarsBotCorpTrackCubes.key`. They stay reached when a track regresses. */
  public triggeredCubePositions: Set<string> = new Set();

  constructor(
    public readonly game: IGame,
    boardData: ReadonlyArray<TrackDefinition>,
    public readonly bonusDeck: MarsBotBonusDeck = MarsBotBonusDeck.create(game.rng, {
      venus: game.gameOptions.expansions.venus,
      colonies: game.gameOptions.expansions.colonies,
      boardName: game.gameOptions.boardName,
      modularMA: game.gameOptions.modularMA,
    }),
  ) {
    this.player = definedOrThrow(game.marsBotPlayer);
    this.humanPlayer = game.players[0];
    this.marsBotBoard = new MarsBotBoard(boardData);
    this.actionDeck = new MarsBotActionDeck(this);
    // Cards that remove, steal or decrease then work on MarsBot's M€ and tracks.
    this.player.setStock(new MarsBotStock(this));
    this.player.setProduction(new MarsBotProduction(this));
  }

  public get difficulty(): Difficulty {
    return this.game.gameOptions.automa.difficulty;
  }

  public get failedActionMc(): number {
    return this.difficulty === Difficulty.EASY ? FAILED_ACTION_MC_EASY : FAILED_ACTION_MC;
  }

  /**
   * Claims a Hard mode milestone on the generation's first turn, then plays the bot's next action deck
   * card, or passes when the deck is empty, and ends its turn.
   */
  public takeTurn(): void {
    if (this.firstTurnCheckedGeneration !== this.game.generation) {
      this.firstTurnCheckedGeneration = this.game.generation;
      this.hardModeFirstTurnMilestone();
    }
    if (this.actionDeck.cards.length === 0) {
      this.game.playerHasPassed(this.player);
      this.game.log('${0} passed', (b) => b.player(this.player));
    } else {
      this.actionDeck.playTopCard();
    }
    this.game.playerIsFinishedTakingActions();
  }

  /**
   * On Hard and Brutal, claims a milestone for 8 M€ when the claimed milestones and the ones the bot
   * meets add up to 3 or more (rulebook A p.11).
   */
  private hardModeFirstTurnMilestone(): void {
    if (this.difficulty < Difficulty.HARD || this.megacredits < 8) {
      return;
    }
    const claimable = this.milestoneAwardEval.getClaimableMilestones();
    if (this.game.claimedMilestones.length + claimable.length < 3) {
      return;
    }
    const milestone = this.milestoneAwardEval.selectMilestone(claimable);
    if (milestone === undefined) {
      return;
    }
    this.milestoneAwardEval.claim(milestone);
    this.loseMc(8);
    this.game.log('${0} loses 8:r:mc: (Hard mode)', (b) => b.player(this.player));
  }

  /**
   * Places the bot's final greeneries, one for each track whose next space is a greenery.
   *
   * The track moves onto that space and the corp's cube there triggers. Nothing chains from that space
   * (BGG 3385156): the game has ended, so a cube's track advances and card draws do nothing, while its
   * M€ and temperature step still count. With no legal space for the tile the track stays, and the bot
   * takes a Failed Action (rulebook A p.8, BGG 3404826).
   */
  public placeFinalGreeneries(): void {
    for (const [trackIndex, track] of this.marsBotBoard.tracks.entries()) {
      if (track.peek() !== 'greenery') {
        continue;
      }
      const name = track.definition.tags[0];
      const space = this.tilePlacer.findGreenerySpace();
      if (space === undefined) {
        this.game.log('${0} has no space for a final greenery (${1} track)', (b) => b.player(this.player).string(name));
        this.turnResolver.failedAction();
        continue;
      }
      // A final greenery raises neither the oxygen nor the TR.
      this.game.addGreenery(this.player, space, false);
      this.gainMc(this.tilePlacer.getTotalPlacementMC(space));
      track.advance();
      this.game.log('${0} places final greenery (${1} track)', (b) => b.player(this.player).string(name));
      this.triggerTrackCube(trackIndex, track.position);
    }
  }

  public getVictoryPoints(): VictoryPointsBreakdown {
    return calculateVictoryPoints(this.player, this);
  }

  /** The generation the game can't go past. The bot wins when it starts (rulebook A, p.10). */
  public get maxGeneration(): number {
    return getAutomaMaxGeneration(this.game.gameOptions.expansions.prelude);
  }

  /** True once the game reaches its generation limit, 20 or 18 with Prelude, which wins it for the bot. */
  public isInstantWin(): boolean {
    return this.game.generation >= this.maxGeneration;
  }

  public get destroyedBonusCards(): number {
    return this.actionDeck.destroyedBonusCards;
  }

  public get actionDeckBonusCard(): BonusCardName | undefined {
    return this.corp?.actionDeckBonusCard;
  }

  /** Septem Tribus uses Gray Eminence (B29) instead of Party Politics (B21), rulebook C, p.6. */
  public get replacesPartyPolitics(): boolean {
    return this.corp?.name === CardName.SEPTUM_TRIBUS;
  }

  public gainMc(amount: number): void {
    if (amount <= 0) {
      return;
    }
    this.megacredits += amount;
    this.corp?.onMcGained?.(this, amount);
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
      this.game.log('${0} is at the end of track ${1}, no effect', (b) => b.player(this.player).number(trackIndex + 1));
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
    this.game.log('${0} resolves bonus card: ${1}', (b) => b.player(this.player).bonusCardName(card.name));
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
    const corp = this.corp;
    if (this.actionDeck.addBonusCard(bonusCardName) && corp !== undefined) {
      this.game.log('${0} (${1}): ${2} added to action deck', (b) => b.player(this.player).cardName(corp.name).bonusCardName(bonusCardName));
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
    const score = award.marsBotScore?.(this) ?? award.getScore(this.player);
    const handicap = this.difficulty === Difficulty.EASY ? -5 : 0;
    return score + handicap + (this.corp?.awardScoreBonus?.(this) ?? 0);
  }

  /** Whether MarsBot meets `milestone`. */
  public canClaimMilestone(milestone: IMilestone): boolean {
    return this.milestoneAwardEval.canClaimMilestone(milestone);
  }

  /** MarsBot's progress in `milestone`. */
  public milestoneScore(milestone: IMilestone): number {
    return milestone.marsBotScore?.(this) ?? milestone.getScore(this.player);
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
    this.temperatureRaises += (this.game.getTemperature() - before) / 2;
  }

  public interceptsParameterRaise(parameter: GlobalParameter): boolean {
    return this.corp?.interceptGlobalParameterRaise?.(this, parameter) ?? false;
  }

  public corpVictoryPoints(): number {
    return this.corp?.vpBonus?.(this) ?? 0;
  }

  public notifyTagResolved(tag: Tag): void {
    this.corp?.onTagResolved?.(this, tag);
  }

  public notifyProjectCardResolved(card: IProjectCard): void {
    this.corp?.onProjectCardResolved?.(this, card);
  }

  public triggerTrackCube(trackIndex: number, position: number): boolean {
    return MarsBotCorpResolver.onTrackAdvanced(this, trackIndex, position);
  }

  public notifyTrackSpaceResolved(trackIndex: number, position: number): void {
    this.corp?.afterTrackSpaceResolved?.(this, trackIndex, position);
  }

  public notifyFailedAction(): void {
    this.corp?.onFailedAction?.(this);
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
      this.game.log('MarsBot (${0}): returns ${1}:i:tr:', (b) => b.bonusCardName(BonusCardName.GOVERNMENT_INTERVENTION).number(trGained));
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

  public notifyColonyPlaced(): void {
    this.corp?.onColonyPlaced?.(this);
  }

  public maybeTrade(bonusCardName: BonusCardName): void {
    this.trader.maybeTrade(bonusCardName);
  }

  /** Sets MarsBot's corporation and runs its setup. */
  public setCorpAndSetup(corp: MarsBotCorp): void {
    this.corp = corp;
    this.game.log('${0} selects corporation: ${1}', (b) => b.player(this.player).cardName(corp.name));
    MarsBotCorpResolver.setupCorp(corp, this);
  }

  public getCorpState(key: string): number {
    return this.corpSpecificState.get(key) ?? 0;
  }

  public setCorpState(key: string, value: number): void {
    this.corpSpecificState.set(key, value);
  }

  public toModel(): MarsBotModel {
    return {
      difficulty: this.difficulty,
      tracks: this.marsBotBoard.tracks.map((track) => ({
        tags: track.definition.tags,
        position: track.position,
        layout: track.definition.layout,
      })),
      actionDeckSize: this.actionDeck.cards.length,
      bonusDeckSize: this.bonusDeck.drawPile.length,
      instantWin: this.isInstantWin(),
      mcPerVP: MarsBotScoring.currentMcPerVP(this.game),
    };
  }

  public serialize(): SerializedMarsBot {
    return {
      trackPositions: this.marsBotBoard.tracks.map((track) => track.position),
      trackRegressedPositions: this.marsBotBoard.tracks.map((track) => Array.from(track.regressedPositions)),
      megacredits: this.megacredits,
      floaters: this.floaters,
      ...this.actionDeck.serialize(),
      bonusDeck: this.bonusDeck.serialize(),
      playedProjectCardNames: this.playedProjectCards.map(toName),
      corpSpecificState: Object.fromEntries(this.corpSpecificState),
      markerSpaceIds: [...this.markerSpaceIds],
      neuralInstanceSpaceId: this.neuralInstanceSpace?.id,
      shippingBoard: this.shippingBoard.serialize(),
      temperatureRaises: this.temperatureRaises,
      firstTurnCheckedGeneration: this.firstTurnCheckedGeneration,
      corpId: this.corp?.name,
      triggeredCubePositions: Array.from(this.triggeredCubePositions),
      player: this.player.serialize(),
    };
  }

  /** Loads the bot. `game` already holds its player. */
  public static deserialize(d: SerializedMarsBot, game: IGame, boardData: ReadonlyArray<TrackDefinition>): MarsBot {
    const marsBot = new MarsBot(game, boardData, MarsBotBonusDeck.deserialize(d.bonusDeck, game.rng));
    marsBot.marsBotBoard.tracks.forEach((track, index) => {
      track.position = d.trackPositions[index];
      track.regressedPositions = new Set(d.trackRegressedPositions[index]);
    });
    marsBot.megacredits = d.megacredits;
    marsBot.floaters = d.floaters;
    marsBot.actionDeck = MarsBotActionDeck.deserialize(d, marsBot);
    marsBot.playedProjectCards = cardsFromJSON(d.playedProjectCardNames);
    marsBot.corpSpecificState = new Map(Object.entries(d.corpSpecificState));
    marsBot.markerSpaceIds = [...d.markerSpaceIds];
    marsBot.neuralInstanceSpace = game.board.spaces.find((space) => space.id === d.neuralInstanceSpaceId);
    marsBot.shippingBoard = MarsBotShippingBoard.deserialize(d.shippingBoard, marsBot);
    marsBot.temperatureRaises = d.temperatureRaises;
    marsBot.firstTurnCheckedGeneration = d.firstTurnCheckedGeneration;
    marsBot.corp = d.corpId === undefined ? undefined : MarsBotCorps.get(d.corpId);
    marsBot.triggeredCubePositions = new Set(d.triggeredCubePositions);
    return marsBot;
  }
}
