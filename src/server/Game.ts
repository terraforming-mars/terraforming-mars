import * as constants from '../common/constants';
import {venusLevelAfterSteps, venusStepsBetween} from './venusNext/venusScale';
import {BeginnerCorporation} from './cards/corporation/BeginnerCorporation';
import {Board} from './boards/Board';
import {getGlobalParameterTracks, GlobalParameterTracks, grantGlobalParameterTrackBonuses} from '@/server/boards/GlobalParameterTracks';
import {CardName} from '../common/cards/CardName';
import {ClaimedMilestone, serializeClaimedMilestones, deserializeClaimedMilestones} from './milestones/ClaimedMilestone';
import {ColonyDealer} from './colonies/ColonyDealer';
import {IColony} from './colonies/IColony';
import {Color} from '../common/Color';
import {ICorporationCard, isICorporationCard} from './cards/corporation/ICorporationCard';
import {Database} from './database/Database';
import {FundedAward, serializeFundedAwards, deserializeFundedAwards} from './awards/FundedAward';
import {IAward} from './awards/IAward';
import {IMilestone} from './milestones/IMilestone';
import {Space} from './boards/Space';
import {Tile} from './Tile';
import {LogMessageBuilder} from './logs/LogMessageBuilder';
import {LogHelper} from './LogHelper';
import {LogMessage} from '../common/logs/LogMessage';
import {milestoneManifest} from './milestones/Milestones';
import {awardManifest} from './awards/Awards';
import {PartyHooks} from './turmoil/parties/PartyHooks';
import {Phase} from '../common/Phase';
import {IPlayer} from './IPlayer';
import {Player} from './Player';
import {PlayerId, GameId, SpectatorId, SpaceId} from '../common/Types';
import {PlayerInput} from './PlayerInput';
import {CardResource} from '../common/CardResource';
import {Resource} from '../common/Resource';
import {AndThen, IDeferredAction, SimpleDeferredAction} from './deferredActions/DeferredAction';
import {Priority} from './deferredActions/Priority';
import {DeferredActionsQueue} from './deferredActions/DeferredActionsQueue';
import {SelectPaymentDeferred} from './deferredActions/SelectPaymentDeferred';
import {SelectInitialCards} from './inputs/SelectInitialCards';
import {PlaceOceanTile} from './deferredActions/PlaceOceanTile';
import {RemoveColonyFromGame} from './deferredActions/RemoveColonyFromGame';
import {GainResourcesDeferred} from './deferredActions/GainResourcesDeferred';
import {SerializedGame} from './SerializedGame';
import {SpaceBonus} from '../common/boards/SpaceBonus';
import {TileType} from '../common/TileType';
import {Turmoil} from './turmoil/Turmoil';
import {AutomaGameSetup} from './automa/AutomaGameSetup';
import {MarsBot} from './automa/MarsBot';
import {Difficulty, getAutomaMaxGeneration} from '@/common/automa/AutomaTypes';
import {GameMode} from '@/common/game/GameMode';
import {AutomaOptions} from '@/common/game/NewGameConfig';
import {RandomMAOptionType} from '../common/ma/RandomMAOptionType';
import {AresHandler} from './ares/AresHandler';
import {AresData} from '../common/ares/AresData';
import {GameSetup} from './GameSetup';
import {GameCards} from './GameCards';
import {GlobalParameter} from '../common/GlobalParameter';
import {AresSetup} from './ares/AresSetup';
import {MoonData} from './moon/MoonData';
import {MoonExpansion} from './moon/MoonExpansion';
import {TurmoilHandler} from './turmoil/TurmoilHandler';
import {GameRandom, SeededRandom, UnseededRandom, deserializeRandom} from '../common/utils/Random';
import {chooseMilestonesAndAwards} from './ma/MilestoneAwardSelector';
import {BoardType} from './boards/BoardType';
import {MultiSet} from 'mnemonist';
import {GrantVenusAltTrackBonusDeferred} from './venusNext/GrantVenusAltTrackBonusDeferred';
import {PathfindersExpansion} from './pathfinders/PathfindersExpansion';
import {PathfindersData} from './pathfinders/PathfindersData';
import {DeltaProject} from './cards/delta/DeltaProject';
import {MiningCard} from './cards/base/MiningCard';
import {AddResourcesToCard} from './deferredActions/AddResourcesToCard';
import {ColonyDeserializer} from './colonies/ColonyDeserializer';
import {GameLoader} from './database/GameLoader';
import {DEFAULT_GAME_OPTIONS, GameOptions} from './game/GameOptions';
import {isShowVP, showVPFromLegacy} from '../common/game/ShowVP';
import {CorporationDeck, PreludeDeck, ProjectDeck, CeoDeck} from '@/server/cards/Decks';
import {Logger} from './logs/Logger';
import {addDays, stringToNumber} from './database/utils';
import {Tag} from '../common/cards/Tag';
import {IGame, Score} from './IGame';
import {GlobalParameterMaximums} from '../common/boards/GlobalParameterMaximums';
import {MarsBoard} from './boards/MarsBoard';
import {UnderworldData} from './underworld/UnderworldData';
import {UnderworldExpansion} from './underworld/UnderworldExpansion';
import {SendDelegateToArea} from './deferredActions/SendDelegateToArea';
import {BuildColony} from './deferredActions/BuildColony';
import {newInitialDraft, newPreludeDraft, newCEOsDraft, newStandardDraft} from './Draft';
import {partition, sum, toID, toName} from '../common/utils/utils';
import {OrOptions} from './inputs/OrOptions';
import {SelectResource} from './inputs/SelectResource';
import {SelectOption} from './inputs/SelectOption';
import {SelectSpace} from './inputs/SelectSpace';
import {maybeRenamedMilestone} from '../common/ma/MilestoneName';
import {maybeRenamedAward} from '../common/ma/AwardName';
import {AresHazards} from './ares/AresHazards';
import {hazardSeverity} from '../common/AresTileType';
import {IStandardProjectCard} from './cards/IStandardProjectCard';
import {BoardName, normalizeBoardName} from '../common/boards/BoardName';
import {SpaceType} from '../common/boards/SpaceType';
import {ICard} from './cards/ICard';
import {generateGameName} from './GameName';
import {byKey} from '@/common/utils/Ordering';
import {sanitizeEscapeVelocityOptions} from '@/common/game/escapeVelocity';
import {ColoniesHandler} from './colonies/ColoniesHandler';

// Can be overridden by tests
let createGameLog: () => Array<LogMessage> = () => [];

export function setGameLog(f: () => Array<LogMessage>) {
  createGameLog = f;
}

export class Game implements IGame, Logger {
  public readonly id: GameId;
  public readonly name: string;
  public readonly gameOptions: Readonly<GameOptions>;
  public readonly gameMode: GameMode;
  public readonly players: ReadonlyArray<IPlayer>;
  public readonly marsBotPlayer: IPlayer | undefined;
  public readonly playersPlusMarsBot: ReadonlyArray<IPlayer>;
  // The API makes this readonly.
  public playersInGenerationOrder: ReadonlyArray<IPlayer> = [];
  /** `playersInGenerationOrder`, with MarsBot in its place when the game has one. */
  public playersPlusMarsBotInGenerationOrder: ReadonlyArray<IPlayer> = [];

  // Game-level data
  public lastSaveId: number = 0;
  private clonedGamedId: string | undefined;
  public rng: GameRandom;
  public spectatorId: SpectatorId;
  public deferredActions: DeferredActionsQueue = new DeferredActionsQueue();
  public createdTime: Date = new Date(0);
  public gameAge: number = 0; // Each log event increases it
  public gameLog: Array<LogMessage> = createGameLog();
  public undoCount: number = 0; // Each undo increases it
  public inputsThisRound = 0;
  public resettable: boolean = false;
  public globalsPerGeneration: Array<Partial<Record<GlobalParameter, number>>> = [];

  public generation: number = 1;
  public phase: Phase = Phase.RESEARCH;
  public projectDeck: ProjectDeck;
  public preludeDeck: PreludeDeck;
  public ceoDeck: CeoDeck;
  public corporationDeck: CorporationDeck;
  public board: MarsBoard;

  // Global parameters
  private oxygenLevel: number = constants.MIN_OXYGEN_LEVEL;
  private temperature: number = constants.MIN_TEMPERATURE;
  private venusScaleLevel: number = constants.MIN_VENUS_SCALE;
  public readonly max: GlobalParameterMaximums;

  // Player data
  public activePlayer: IPlayer;
  /** Players that are done with the game after final greenery placement. */
  private donePlayers = new Set<PlayerId>();
  private passedPlayers = new Set<PlayerId>();
  private researchedPlayers = new Set<PlayerId>();
  /** The first player of this generation. */
  public first: IPlayer;

  // Drafting
  public draftRound: number = 1;
  public initialDraftIteration: number = 1;

  // Milestones and awards
  public claimedMilestones: Array<ClaimedMilestone> = [];
  public milestones: Array<IMilestone> = [];
  public fundedAwards: Array<FundedAward> = [];
  public awards: Array<IAward> = [];

  // Expansion-specific data
  public colonies: Array<IColony> = [];
  public discardedColonies: Array<IColony> = []; // Not serialized
  public turmoil: Turmoil | undefined;
  public aresData: AresData | undefined;
  public moonData: MoonData | undefined;
  public pathfindersData: PathfindersData | undefined;
  public underworldData: UnderworldData = UnderworldExpansion.initializeGameWithoutUnderworld();
  public inTurmoil: boolean = false;

  // Card-specific data
  // Mons Insurance promo corp
  public monsInsuranceOwner: IPlayer | undefined; // Not serialized
  // Crash Site promo project
  public someoneHasRemovedOtherPlayersPlants: boolean = false;
  // Syndicate Pirate Raids
  public syndicatePirateRaider?: PlayerId;
  // Gagarin Mobile Base
  public gagarinBase: Array<SpaceId> = [];
  // St. Joseph of Cupertino Mission
  stJosephCathedrals: Array<SpaceId> = [];
  // Mars Nomads
  nomadSpace: SpaceId | undefined = undefined;
  // Trade Embargo
  public tradeEmbargo: boolean = false;
  // Behold The Emperor
  public beholdTheEmperor: boolean = false;
  // Double Down
  public inDoubleDown: boolean = false;
  public doubleDownPrelude: CardName | undefined = undefined;

  // Vermin
  public verminInEffect: boolean = false;
  public exploitationOfVenusInEffect: boolean = false;

  /* The set of tags available in this game. */
  public readonly tags: ReadonlyArray<Tag>;

  public underworldDraftEnabled = true;
  public readonly globalParameterTracks: GlobalParameterTracks;
  public readonly standardProjects: ReadonlyArray<IStandardProjectCard>;

  public marsBot: MarsBot | undefined;

  private constructor(
    id: GameId,
    name: string,
    players: Array<IPlayer>,
    marsBotPlayer: IPlayer | undefined,
    first: PlayerId,
    activePlayer: PlayerId,
    spectatorId: SpectatorId,
    gameOptions: GameOptions,
    rng: GameRandom,
    board: MarsBoard,
    projectDeck: ProjectDeck,
    corporationDeck: CorporationDeck,
    preludeDeck: PreludeDeck,
    ceoDeck: CeoDeck,
    tags: ReadonlyArray<Tag>) {
    this.id = id;
    this.name = name;
    this.gameOptions = {...gameOptions};
    this.players = players;
    if (gameOptions.automa.enabled) {
      this.gameMode = 'automa';
    } else {
      this.gameMode = players.length === 1 ? 'solo' : 'multiplayer';
    }
    // Set before the active player is looked up, since MarsBot can be the active player.
    this.marsBotPlayer = marsBotPlayer;
    this.playersPlusMarsBot = marsBotPlayer === undefined ? players : [...players, marsBotPlayer];
    const playerIds = players.map(toID);
    const playersPlusMarsBotIds = this.playersPlusMarsBot.map(toID);
    if (playersPlusMarsBotIds.includes(first) === false) {
      throw new Error('Cannot find first player ' + first + ' in [' + playersPlusMarsBotIds + ']');
    }
    if (playersPlusMarsBotIds.includes(activePlayer) === false) {
      throw new Error('Cannot find active player ' + activePlayer + ' in [' + playersPlusMarsBotIds + ']');
    }
    if (new Set(playerIds).size !== players.length) {
      throw new Error('Duplicate player found: [' + playerIds + ']');
    }
    const colors = players.map((p) => p.color);
    if (new Set(colors).size !== players.length) {
      throw new Error('Duplicate color found: [' + colors + ']');
    }

    this.activePlayer = this.getPlayerById(activePlayer);
    this.first = this.getPlayerById(first);
    this.setFirstPlayer(this.first);
    this.spectatorId = spectatorId;
    this.rng = rng;
    this.projectDeck = projectDeck;
    this.corporationDeck = corporationDeck;
    this.preludeDeck = preludeDeck;
    this.ceoDeck = ceoDeck;
    this.board = board;
    this.max = board.max;

    this.players.forEach((player) => {
      player.setup(this);
      if (player.tableau.has(CardName.MONS_INSURANCE)) {
        this.monsInsuranceOwner = player;
      }
    });
    this.marsBotPlayer?.setup(this);

    this.tags = tags;
    this.globalParameterTracks = getGlobalParameterTracks(gameOptions.boardName);
    this.standardProjects = this.computeStandardProjects();
  }

  private setFirstPlayer(first: IPlayer) {
    if (this.gameMode !== 'solo') {
      this.log('First player this generation is ${0}', (b) => b.player(first));
    }
    this.first = first;
    const e = [...this.playersPlusMarsBot, ...this.playersPlusMarsBot];
    const idx = e.findIndex((p) => p.id === this.first.id);
    this.playersPlusMarsBotInGenerationOrder = e.slice(idx, idx + this.playersPlusMarsBot.length);
    this.playersInGenerationOrder = this.playersPlusMarsBotInGenerationOrder.filter((p) => p !== this.marsBotPlayer);
  }

  public static newInstance(id: GameId,
    players: Array<IPlayer>,
    firstPlayer: PlayerId,
    spectatorId: SpectatorId,
    partialOptions: Partial<GameOptions> = {},
    rng: GameRandom = new SeededRandom(0)): Game {
    const gameOptions = {...DEFAULT_GAME_OPTIONS, ...partialOptions};

    if (gameOptions.clonedGamedId !== undefined) {
      throw new Error('Cloning should not come through this execution path.');
    }
    if (gameOptions.customPreludes !== undefined && gameOptions.customPreludes.includes(CardName.DELTA_PROJECT)) {
      throw new Error('Delta Project cannot be included in custom preludes. It is given to all players as part of the Delta Project.');
    }
    if (gameOptions.bannedCards !== undefined && gameOptions.bannedCards.includes(CardName.DELTA_PROJECT)) {
      throw new Error('Delta Project cannot be banned. It is given to all players as part of the Delta Project.');
    }

    const board = GameSetup.newBoard(gameOptions, rng);
    const gameCards = new GameCards(gameOptions);

    const projectDeck = new ProjectDeck(gameCards.getProjectCards(), [], rng);
    projectDeck.shuffle();

    let corporationCards = gameCards.getCorporationCards();
    if (gameOptions.automa.enabled) {
      corporationCards = AutomaGameSetup.filterCorporationCards(corporationCards);
    }
    const corporationDeck = new CorporationDeck(corporationCards, [], rng);
    corporationDeck.shuffle();

    const preludeDeck = new PreludeDeck(gameCards.getPreludeCards(), [], rng);
    preludeDeck.shuffle();

    const ceoDeck = new CeoDeck(gameCards.getCeoCards(), [], rng);
    ceoDeck.shuffle();

    const activePlayer = firstPlayer;

    const tags = new Set<Tag>();
    for (const deck of [projectDeck, corporationDeck, preludeDeck, ceoDeck]) {
      for (const card of deck.drawPile) {
        for (const tag of card.tags) {
          tags.add(tag);
        }
      }
    }

    if (players.length === 1 && !gameOptions.automa.enabled) {
      gameOptions.draftVariant = false;
      gameOptions.initialDraftVariant = false;
      gameOptions.preludeDraftVariant = false;
      gameOptions.randomMA = RandomMAOptionType.NONE;
      gameOptions.customMA = undefined;

      // Single player game player starts with 14TR
      players[0].setTerraformRating(14);
    }

    const name = generateGameName(UnseededRandom.INSTANCE);
    const marsBotPlayer = gameOptions.automa.enabled ? AutomaGameSetup.createMarsBotPlayer(id) : undefined;
    const game = new Game(id, name, players, marsBotPlayer, firstPlayer, activePlayer, spectatorId, gameOptions, rng, board, projectDeck, corporationDeck, preludeDeck, ceoDeck, Array.from(tags));
    // This evaluation of created time doesn't match what's stored in the database, but that's fine.
    game.createdTime = new Date();
    // Initialize Ares data
    if (gameOptions.expansions.ares) {
      game.aresData = AresSetup.initialData(gameOptions.aresHazards, players);
    }

    const {milestones, awards} = chooseMilestonesAndAwards(gameOptions);
    game.milestones = milestones.map(milestoneManifest.createOrThrow);
    game.awards = awards.map(awardManifest.createOrThrow);

    // Add colonies stuff
    if (gameOptions.expansions.colonies) {
      const colonyDealer = new ColonyDealer(rng, gameOptions);
      colonyDealer.drawColonies(players.length);
      game.colonies = colonyDealer.colonies;
      game.discardedColonies = colonyDealer.discardedColonies;
    }

    // Add Turmoil stuff
    if (gameOptions.expansions.turmoil) {
      game.turmoil = Turmoil.newInstance(game, gameOptions.politicalAgendasExtension);
    }

    // Must configure this before solo placement.
    if (gameOptions.expansions.underworld) {
      game.underworldData = UnderworldExpansion.initialize(rng, gameOptions.boardName === BoardName.AMAZONIS_PLANITIA);
    }

    if (players.length === 1) {
      if (marsBotPlayer !== undefined) {
        game.marsBot = AutomaGameSetup.setup(game, marsBotPlayer);
      } else {
        //  Setup solo player's starting tiles
        GameSetup.setupNeutralPlayer(game);
      }
    }

    // Setup Ares hazards
    if (gameOptions.expansions.ares && gameOptions.aresHazards) {
      AresSetup.setupHazards(game);
    }

    if (gameOptions.expansions.moon) {
      game.moonData = MoonExpansion.initialize(gameOptions, rng);
    }

    if (gameOptions.expansions.pathfinders) {
      game.pathfindersData = PathfindersExpansion.initialize(game);
    }

    if (game.gameOptions.expansions.deltaProject) {
      for (const player of game.players) {
        player.preludeCardsInHand.push(new DeltaProject());
        player.deltaProjectData = {position: 0, jovianBonus: false};
      }
    }

    // Failsafe for exceeding corporation pool
    // (I do not think this is necessary any further given how corporation cards are stored now)
    const minCorpsRequired = players.length * gameOptions.startingCorporations;
    if (minCorpsRequired > corporationDeck.drawPile.length) {
      gameOptions.startingCorporations = 2;
    }

    // Initialize each player:
    // Give them their corporation cards, other cards, starting production,
    // handicaps.
    for (const player of game.playersInGenerationOrder) {
      player.setTerraformRating(player.terraformRating + player.handicap);
      if (!gameOptions.expansions.corpera) {
        player.production.override({
          megacredits: 1,
          steel: 1,
          titanium: 1,
          plants: 1,
          energy: 1,
          heat: 1,
        });
      }

      if (!player.beginner ||
        // Bypass beginner choice if any extension is chosen
        gameOptions.expansions.ceo ||
        gameOptions.expansions.prelude ||
        gameOptions.expansions.prelude2 ||
        gameOptions.expansions.venus ||
        gameOptions.expansions.colonies ||
        gameOptions.expansions.turmoil ||
        gameOptions.initialDraftVariant ||
        gameOptions.preludeDraftVariant ||
        gameOptions.expansions.underworld ||
        gameOptions.expansions.moon) {
        player.dealtCorporationCards.push(...corporationDeck.drawN(game, gameOptions.startingCorporations));
        if (gameOptions.initialDraftVariant === false) {
          player.dealtProjectCards.push(...projectDeck.drawN(game, 10));
        }
        if (gameOptions.expansions.prelude) {
          gameOptions.startingPreludes = Math.max(gameOptions.startingPreludes ?? 0, constants.PRELUDE_CARDS_DEALT_PER_PLAYER);
          player.dealtPreludeCards.push(...preludeDeck.drawN(game, gameOptions.startingPreludes));
        }
        if (gameOptions.expansions.ceo) {
          gameOptions.startingCeos = Math.max(gameOptions.startingCeos ?? 0, constants.CEO_CARDS_DEALT_PER_PLAYER);
          player.dealtCeoCards.push(...ceoDeck.drawN(game, gameOptions.startingCeos));
        }
      } else {
        game.playerHasPickedCorporationCard(player, new BeginnerCorporation());
      }
    }

    // Print game_id if solo game
    if (players.length === 1) {
      game.log('The id of this game is ${0}', (b) => b.rawString(id));
    }

    players.forEach((player) => {
      game.log('Good luck ${0}!', (b) => b.player(player), {reservedFor: player});
    });

    game.log('Generation ${0}', (b) => b.forNewGeneration().number(game.generation));

    game.gotoInitialPhase();

    return game;
  }

  /** Properly starts the game with the project draft, or initial research phase. */
  private gotoInitialPhase(): void {
    // Initial Draft
    if (this.gameOptions.initialDraftVariant) {
      this.phase = Phase.INITIALDRAFTING;
      newInitialDraft(this).startDraft();
    } else {
      this.gotoInitialResearchPhase();
    }
  }

  public save(): void {
    GameLoader.getInstance().saveGame(this);
  }

  public serialize(): SerializedGame {
    const result: SerializedGame = {
      activePlayer: this.activePlayer.id,
      awards: this.awards.map(toName),
      beholdTheEmperor: this.beholdTheEmperor,
      board: this.board.serialize(),
      claimedMilestones: serializeClaimedMilestones(this.claimedMilestones),
      ceoDeck: this.ceoDeck.serialize(),
      colonies: this.colonies.map((colony) => colony.serialize()),
      corporationDeck: this.corporationDeck.serialize(),
      createdTimeMs: this.createdTime.getTime(),
      rng: this.rng.serialize(),
      deferredActions: [],
      donePlayers: Array.from(this.donePlayers),
      draftRound: this.draftRound,
      exploitationOfVenusInEffect: this.exploitationOfVenusInEffect,
      first: this.first.id,
      fundedAwards: serializeFundedAwards(this.fundedAwards),
      gagarinBase: this.gagarinBase,
      stJosephCathedrals: this.stJosephCathedrals,
      nomadSpace: this.nomadSpace,
      gameAge: this.gameAge,
      gameLog: this.gameLog,
      gameOptions: this.gameOptions,
      generation: this.generation,
      globalsPerGeneration: this.globalsPerGeneration,
      id: this.id,
      initialDraftIteration: this.initialDraftIteration,
      lastSaveId: this.lastSaveId,
      milestones: this.milestones.map(toName),
      moonData: MoonData.serialize(this.moonData),
      name: this.name,
      oxygenLevel: this.oxygenLevel,
      passedPlayers: Array.from(this.passedPlayers),
      pathfindersData: PathfindersData.serialize(this.pathfindersData),
      phase: this.phase,
      players: this.players.map((p) => p.serialize()),
      preludeDeck: this.preludeDeck.serialize(),
      projectDeck: this.projectDeck.serialize(),
      researchedPlayers: Array.from(this.researchedPlayers),
      someoneHasRemovedOtherPlayersPlants: this.someoneHasRemovedOtherPlayersPlants,
      spectatorId: this.spectatorId,
      syndicatePirateRaider: this.syndicatePirateRaider,
      tags: this.tags,
      temperature: this.temperature,
      tradeEmbargo: this.tradeEmbargo,
      underworldData: this.underworldData,
      undoCount: this.undoCount,
      venusScaleLevel: this.venusScaleLevel,
      verminInEffect: this.verminInEffect,
    };
    if (this.aresData !== undefined) {
      result.aresData = this.aresData;
    }
    if (this.clonedGamedId !== undefined) {
      result.clonedGamedId = this.clonedGamedId;
    }
    if (this.turmoil !== undefined) {
      result.turmoil = this.turmoil.serialize();
    }
    if (this.marsBot !== undefined) {
      result.automaState = this.marsBot.serialize();
    }
    return result;
  }

  // Function to retrieve a player by it's id
  public getPlayerById(id: PlayerId): IPlayer {
    const player = this.playersPlusMarsBot.find((p) => p.id === id);
    if (player === undefined) {
      throw new Error(`player ${id} does not exist on game ${this.id}`);
    }
    return player;
  }

  public defer<T>(action: IDeferredAction<T>, priority?: Priority): AndThen<T> {
    if (priority !== undefined) {
      action.priority = priority;
    }
    this.deferredActions.push(action);
    return action;
  }

  /**
   * Run every deferred action, including any added while running them, and then call `cb`.
   */
  public drainQueue(cb: () => void): void {
    this.deferredActions.runAll(cb);
  }

  public milestoneClaimed(milestone: IMilestone): boolean {
    return this.claimedMilestones.some(
      (claimedMilestone) => claimedMilestone.milestone.name === milestone.name,
    );
  }

  /**
   * Records that `player` claimed `milestone` and pays Van Allen's owner.
   *
   * The caller has already checked that `milestone` is unclaimed and charged `player`.
   */
  public claimMilestone(player: IPlayer, milestone: IMilestone): void {
    this.log('${0} claimed ${1} milestone', (b) => b.player(player).milestone(milestone));
    this.claimedMilestones.push({player, milestone});
    // VanAllen CEO Hook for Milestones
    const vanAllen = this.getCardPlayerOrUndefined(CardName.VANALLEN);
    if (vanAllen !== undefined) {
      vanAllen.stock.add(Resource.MEGACREDITS, 3, {log: true, from: {card: CardName.VANALLEN}});
    }
  }

  public marsIsTerraformed(): boolean {
    const oxygenMaxed = this.oxygenLevel >= this.max.oxygen;
    const temperatureMaxed = this.temperature >= this.max.temperature;
    const oceansMaxed = !this.canAddOcean();
    let globalParametersMaxed = oxygenMaxed && temperatureMaxed && oceansMaxed;

    if (this.moonData && this.gameOptions.requiresMoonTrackCompletion) {
      const moonMaxed =
        this.moonData.habitatRate === constants.MAXIMUM_HABITAT_RATE &&
        this.moonData.miningRate === constants.MAXIMUM_MINING_RATE &&
        this.moonData.logisticRate === constants.MAXIMUM_LOGISTIC_RATE;
      globalParametersMaxed = globalParametersMaxed && moonMaxed;
    }

    const venusMaxed = this.getVenusScaleLevel() === this.max.venus;
    // Solo games with Venus needs Venus maxed to end the game.
    if (this.gameMode === 'solo' && this.gameOptions.expansions.venus) {
      return globalParametersMaxed && venusMaxed;
    }
    // Option "requiresVenusTrackCompletion" also makes maximizing Venus a game-end requirement
    if (this.gameOptions.expansions.venus && this.gameOptions.requiresVenusTrackCompletion) {
      return globalParametersMaxed && venusMaxed;
    }
    return globalParametersMaxed;
  }

  public lastSoloGeneration(): number {
    const options = this.gameOptions;
    if (options.automa.enabled) {
      return getAutomaMaxGeneration(options.expansions.prelude);
    }
    let lastGeneration = 14;
    if (options.expansions.prelude) {
      lastGeneration -= 2;
    }

    // Only add 2 more generations when using the track completion option
    // and not the solo TR option.
    if (options.expansions.moon) {
      if (!options.soloTR && options.requiresMoonTrackCompletion) {
        lastGeneration += 2;
      }
    }
    if (!options.soloTR && options.boardName === BoardName.AMAZONIS_PLANITIA) {
      lastGeneration += 1;
    }
    return lastGeneration;
  }

  public isSoloModeWin(): boolean {
    // Solo TR victory condition
    if (this.gameOptions.soloTR) {
      return this.players[0].terraformRating >= 63;
    }

    // Complete terraforming victory condition.
    if (!this.marsIsTerraformed()) {
      return false;
    }

    // Ares Extreme: Solo player must remove all unprotected hazards to win
    if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant) {
      if (this.board.getUnprotectedHazards().length > 0) {
        return false;
      }
    }

    // This last conditional doesn't make much sense to me. It's only ever really used
    // on the client at components/GameEnd.ts. Which is probably why it doesn't make
    // obvious sense why when this generation is earlier than the last generation
    // of the game means "true, is solo mode win."
    return this.generation <= this.lastSoloGeneration();
  }

  public getAwardFundingCost(): number {
    return 8 + (6 * this.fundedAwards.length);
  }

  public fundAward(player: IPlayer, award: IAward): void {
    if (this.allAwardsFunded()) {
      throw new Error('All awards already funded');
    }
    this.log('${0} funded ${1} award',
      (b) => b.player(player).award(award));

    if (this.hasBeenFunded(award)) {
      throw new Error(award.name + ' cannot is already funded.');
    }
    this.fundedAwards.push({
      award: award,
      player: player,
    });
  }

  public hasBeenFunded(award: IAward): boolean {
    return this.fundedAwards.some(
      (fundedAward) => fundedAward.award.name === award.name,
    );
  }

  public allAwardsFunded(): boolean {
    // Awards are disabled for solo games, but not for a game against MarsBot.
    if (this.gameMode === 'solo') {
      return true;
    }

    return this.fundedAwards.length >= constants.MAX_AWARDS;
  }

  public allMilestonesClaimed(): boolean {
    // Milestones are disabled for solo games, but not for a game against MarsBot.
    if (this.gameMode === 'solo') {
      return true;
    }

    return this.claimedMilestones.length >= constants.MAX_MILESTONES;
  }

  private playerHasPickedCorporationCard(player: IPlayer, corporationCard: ICorporationCard): void {
    player.pickedCorporationCard = corporationCard;
    // Timer could be previously enabled, enabling twice is reentrant safe
    player.timer.enable();
    const players = this.playersInGenerationOrder;
    if (players.every((p) => p.pickedCorporationCard !== undefined)) {
      for (const p of players) {
        // This if clause is necessary because `every` above doesn't help.
        if (p.pickedCorporationCard) {
          p.playCorporationCard(p.pickedCorporationCard);
        }
      }
    }
  }

  private selectInitialCards(player: IPlayer): PlayerInput {
    return new SelectInitialCards(player, (corporation: ICorporationCard) => {
      this.playerHasPickedCorporationCard(player, corporation);
      return undefined;
    });
  }

  public hasPassedThisActionPhase(player: IPlayer): boolean {
    return this.passedPlayers.has(player.id);
  }

  private setNextFirstPlayer() {
    const spaceWargamesOwner = this.getCardPlayerOrUndefined(CardName.SPACE_WARGAMES);
    if (spaceWargamesOwner) {
      const spaceWargames = spaceWargamesOwner.tableau.get(CardName.SPACE_WARGAMES);
      // This was set last generation hence the -1.
      if (spaceWargames?.generationUsed === this.generation - 1) {
        this.overrideFirstPlayer(spaceWargamesOwner);
        return;
      }
    }
    this.incrementFirstPlayer();
  }

  // Public for testing.
  public incrementFirstPlayer(): void {
    let firstIndex = this.playersPlusMarsBot.map(toID).indexOf(this.first.id);
    if (firstIndex === -1) {
      throw new Error('Didn\'t find player');
    }
    firstIndex = (firstIndex + 1) % this.playersPlusMarsBot.length;
    const first = this.playersPlusMarsBot[firstIndex];
    this.setFirstPlayer(first);
  }

  // Only used in the prelude The New Space Race and card Space Wargames.
  public overrideFirstPlayer(newFirstPlayer: IPlayer): void {
    if (newFirstPlayer.game.id !== this.id) {
      throw new Error(`player ${newFirstPlayer.id} is not part of this game`);
    }
    this.setFirstPlayer(newFirstPlayer);
  }

  public gotoInitialResearchPhase(): void {
    this.phase = Phase.RESEARCH;

    this.save();

    for (const player of this.players) {
      if (player.pickedCorporationCard === undefined && player.dealtCorporationCards.length > 0) {
        player.setWaitingFor(this.selectInitialCards(player));
      }
    }
    if (this.players.length === 1 && this.gameOptions.expansions.colonies) {
      this.players[0].production.add(Resource.MEGACREDITS, -2);
      this.defer(new RemoveColonyFromGame(this.players[0]));
    }
  }

  public gotoResearchPhase(): void {
    this.phase = Phase.RESEARCH;
    this.researchedPlayers.clear();
    this.save();
    this.marsBot?.hooks.handleResearchPhase();
    this.players.forEach((player) => {
      player.runResearchPhase();
    });
  }

  private gotoDraftPhase(): void {
    this.phase = Phase.DRAFTING;
    this.draftRound = 1;
    newStandardDraft(this).startDraft();
  }

  public gameIsOver(): boolean {
    if (this.gameMode === 'solo') {
      // Solo games continue until the designated generation end even if Mars is already terraformed
      return this.generation === this.lastSoloGeneration();
    }
    return this.marsBot?.hooks.isGameOver() ?? this.marsIsTerraformed();
  }

  public isDoneWithFinalProduction(): boolean {
    return this.phase === Phase.END || (this.gameIsOver() && this.phase === Phase.PRODUCTION);
  }

  private gotoProductionPhase(): void {
    this.phase = Phase.PRODUCTION;
    this.passedPlayers.clear();
    this.someoneHasRemovedOtherPlayersPlants = false;
    this.players.forEach((player) => {
      player.colonies.cardDiscount = 0; // Iapetus reset hook
      player.runProductionPhase();
    });
    this.postProductionPhase();
  }

  private postProductionPhase(): void {
    this.drainQueue(() => {
      if (this.gameIsOver()) {
        this.log('Final greenery placement', (b) => b.forNotice());
        this.takeNextFinalGreeneryAction();
        return;
      } else {
        this.players.forEach((player) => {
          player.colonies.returnTradeFleets();
        });
      }

      // solar Phase Option
      this.phase = Phase.SOLAR;

      // Maybe spawn a new hazard on Mars every 3 generations
      if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant && this.generation % 3 === 0) {
        const direction = Math.floor(this.rng.nextInt(2)) === 0 ? 'top' : 'bottom';
        const tileType = this.board.getOceanSpaces().length >= 3 ? TileType.EROSION_MILD : TileType.DUST_STORM_MILD;

        try {
          const space = AresHazards.randomlyPlaceHazard(this, tileType, direction);
          this.log('${0} placed at ${1}', (b) => b.tileType(tileType).space(space));
        } catch (e) {
          // #7734, the map is probably full.
          this.log('The map is full. No random hazard can be placed this generation.');
        }
      }

      if (this.gameOptions.solarPhaseOption && ! this.marsIsTerraformed()) {
        this.gotoWorldGovernmentTerraforming();
        return;
      }
      this.finishSolarPhase();
    });
  }

  private finishSolarPhase() {
    this.drainQueue(() => {
      ColoniesHandler.endGeneration(this);
      UnderworldExpansion.endGeneration(this);
      this.gotoTurmoilPhase();
    });
  }

  private gotoTurmoilPhase() {
    const turmoil = this.turmoil;
    if (turmoil === undefined) {
      this.startGeneration();
      return;
    }

    // this.phase = Phase.TURMOIL;
    this.inTurmoil = true;
    turmoil.runTurmoilPhase(this, () => {
      // The new government might have added actions.
      this.drainQueue(() => {
        this.inTurmoil = false;
        this.startGeneration();
      });
    });
  }

  private updatePlayerVPForTheGeneration(): void {
    this.players.forEach((player) => {
      player.victoryPointsByGeneration.push(player.getVictoryPoints().total);
    });
    this.marsBot?.hooks.updateVPForGeneration();
  }

  private updateGlobalsForTheGeneration(): void {
    if (!Array.isArray(this.globalsPerGeneration)) {
      this.globalsPerGeneration = [];
    }
    this.globalsPerGeneration.push({});
    const entry = this.globalsPerGeneration[this.globalsPerGeneration.length - 1];
    entry[GlobalParameter.TEMPERATURE] = this.temperature;
    entry[GlobalParameter.OXYGEN] = this.oxygenLevel;
    entry[GlobalParameter.OCEANS] = this.board.getOceanSpaces().length;
    if (this.gameOptions.expansions.venus) {
      entry[GlobalParameter.VENUS] = this.venusScaleLevel;
    }
    if (this.moonData) {
      entry[GlobalParameter.MOON_HABITAT_RATE] = this.moonData.habitatRate;
      entry[GlobalParameter.MOON_MINING_RATE] = this.moonData.miningRate;
      entry[GlobalParameter.MOON_LOGISTIC_RATE] = this.moonData.logisticRate;
    }
  }

  private startGeneration() {
    this.phase = Phase.INTERGENERATION;
    this.updatePlayerVPForTheGeneration();
    this.updateGlobalsForTheGeneration();

    this.generation++;
    this.log('Generation ${0}', (b) => b.forNewGeneration().number(this.generation));

    const marsBot = this.marsBot;
    if (marsBot?.isInstantWin()) {
      this.log('${0} wins! (Generation limit reached)', (b) => b.player(marsBot.player));
      this.gotoEndGame();
      return;
    }

    this.setNextFirstPlayer();

    this.players.forEach((player) => {
      player.hasIncreasedTerraformRatingThisGeneration = false;
      if (player.tableau.has(CardName.PRESERVATION_PROGRAM)) {
        player.preservationProgram = true;
      }
      player.trThisGeneration = 0;
    });

    if (this.gameOptions.draftVariant) {
      this.gotoDraftPhase();
    } else {
      this.gotoResearchPhase();
    }
  }

  private gotoWorldGovernmentTerraforming() {
    this.worldGovernmentTerraforming();
  }

  public worldGovernmentTerraformingInput(player: IPlayer): OrOptions {
    const orOptions = new OrOptions()
      .setTitle('Select action for World Government Terraforming')
      .setButtonLabel('Confirm');
    if (this.getTemperature() < this.max.temperature) {
      orOptions.options.push(
        new SelectOption('Increase temperature', 'Increase')
          .annotate(GlobalParameter.TEMPERATURE)
          .andThen(() => {
            this.increaseTemperature(player, 1);
            return undefined;
          }),
      );
    }
    if (this.getOxygenLevel() < this.max.oxygen) {
      orOptions.options.push(
        new SelectOption('Increase oxygen', 'Increase')
          .annotate(GlobalParameter.OXYGEN)
          .andThen(() => {
            this.increaseOxygenLevel(player, 1);
            return undefined;
          }),
      );
    }
    if (this.canAddOcean()) {
      orOptions.options.push(
        new SelectSpace('Add an ocean', this.board.getAvailableSpacesForOcean(player))
          .annotate(GlobalParameter.OCEANS)
          .andThen((space) => {
            this.addOcean(player, space);
            // TODO(kberg): Merge with the tile placement log, so one ocean isn't logged twice.
            this.log('${0} (as World Government) +1 :g:ocean:', (b) => b.player(player));
            return undefined;
          }),
      );
    }
    if (this.getVenusScaleLevel() < this.max.venus && this.gameOptions.expansions.venus) {
      orOptions.options.push(
        new SelectOption('Increase Venus scale', 'Increase').andThen(() => {
          this.increaseVenusScaleLevel(player, 1);
          return undefined;
        }),
      );
    }

    if (this.gameOptions.expansions.ares && this.gameOptions.aresExtremeVariant && this.gameMode === 'solo') {
      const unprotectedHazardSpaces = this.board.getUnprotectedHazards();

      if (unprotectedHazardSpaces.length > 0) {
        orOptions.options.push(
          new SelectSpace(
            'Remove an unprotected hazard',
            unprotectedHazardSpaces).andThen((space) => {
            space.tile = undefined;
            this.log('${0} (as World Government) removed a hazard tile', (b) => b.player(player));
            return undefined;
          }),
        );
      }
    }

    const moonData = this.moonData;
    if (moonData) {
      if (moonData.habitatRate < constants.MAXIMUM_HABITAT_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon habitat rate', 'Increase').andThen(() => {
            MoonExpansion.raiseHabitatRate(player, 1);
            return undefined;
          }),
        );
      }

      if (moonData.miningRate < constants.MAXIMUM_MINING_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon mining rate', 'Increase').andThen(() => {
            MoonExpansion.raiseMiningRate(player, 1);
            return undefined;
          }),
        );
      }

      if (moonData.logisticRate < constants.MAXIMUM_LOGISTIC_RATE) {
        orOptions.options.push(
          new SelectOption('Increase the Moon logistic rate', 'Increase').andThen(() => {
            MoonExpansion.raiseLogisticRate(player, 1);
            return undefined;
          }),
        );
      }
    }

    return orOptions;
  }

  public worldGovernmentTerraforming(): void {
    // Not `first`, since that can be MarsBot.
    const player = this.playersInGenerationOrder[0];
    const input = this.worldGovernmentTerraformingInput(player);
    player.setWaitingFor(input, () => {
      this.finishSolarPhase();
    });
  }

  public temporarySolarPhase(player: IPlayer, cb: () => void): void {
    // This temporarily changes the game phase to Solar so the current player does not
    // benefit from the global parameter change.
    const savedPhase = this.phase;
    this.phase = Phase.SOLAR;
    cb();

    this.defer(new SimpleDeferredAction(player, () => {
      this.phase = savedPhase;
      return undefined;
    }), Priority.BACK_OF_THE_LINE);
  }

  private allPlayersHavePassed(): boolean {
    for (const player of this.playersPlusMarsBot) {
      if (!this.hasPassedThisActionPhase(player)) {
        return false;
      }
    }
    return true;
  }

  public playerHasPassed(player: IPlayer): void {
    this.passedPlayers.add(player.id);
  }

  public hasResearched(player: IPlayer): boolean {
    return this.researchedPlayers.has(player.id);
  }

  public playerIsFinishedWithResearchPhase(player: IPlayer): void {
    this.deferredActions.runAllFor(player, () => {
      this.researchedPlayers.add(player.id);
      if (this.researchedPlayers.size === this.players.length) {
        this.researchedPlayers.clear();
        this.phase = Phase.ACTION;
        this.passedPlayers.clear();
        this.potentiallyChangeFirstPlayer();

        this.startActionsForPlayer(this.first);
      }
    });
  }

  public getPlayerBefore(player: IPlayer): IPlayer {
    const playerIndex = this.playersPlusMarsBot.indexOf(player);
    if (playerIndex === -1) {
      throw new Error(`Player ${player.id} not in game ${this.id}`);
    }

    // Go to the end of the array if stand at the start
    return this.playersPlusMarsBot[(playerIndex === 0) ? this.playersPlusMarsBot.length - 1 : playerIndex - 1];
  }

  public getPlayerAfter(player: IPlayer): IPlayer {
    const playerIndex = this.playersPlusMarsBot.indexOf(player);

    if (playerIndex === -1) {
      throw new Error(`Player ${player.id} not in game ${this.id}`);
    }

    // Go to the beginning of the array if we reached the end
    return this.playersPlusMarsBot[(playerIndex + 1 >= this.playersPlusMarsBot.length) ? 0 : playerIndex + 1];
  }

  public playerIsFinishedTakingActions(): void {
    this.drainQueue(() => {
      this.inputsThisRound = 0;

      // This next section can be done more simply.
      if (this.allPlayersHavePassed()) {
        this.gotoProductionPhase();
        return;
      }

      const nextPlayer = this.getPlayerAfter(this.activePlayer);
      if (!this.hasPassedThisActionPhase(nextPlayer)) {
        this.startActionsForPlayer(nextPlayer);
      } else {
        // Recursively find the next player
        this.activePlayer = nextPlayer;
        this.playerIsFinishedTakingActions();
      }
    });
  }

  private async gotoEndGame(): Promise<void> {
    // Log id or cloned game id
    if (this.clonedGamedId !== undefined && this.clonedGamedId.startsWith('#')) {
      const clonedGamedId = this.clonedGamedId;
      this.log('This game was a clone from game ${0}', (b) => b.rawString(clonedGamedId));
    } else {
      const id = this.id;
      this.log('This game id was ${0}', (b) => b.rawString(id));
    }

    const scores: Array<Score> = [];
    this.players.forEach((player) => {
      const corporation = player.playedCards.filter(isICorporationCard).map(toName).join('|');
      const vpb = player.getVictoryPoints();
      scores.push({corporation: corporation, playerScore: vpb.total});
    });

    Database.getInstance().saveGameResults(this.id, this.players.length, this.generation, this.gameOptions, scores);
    this.phase = Phase.END;
    const gameLoader = GameLoader.getInstance();
    await gameLoader.saveGame(this);
    gameLoader.completeGame(this);
  }

  // Part of final greenery placement.
  public canPlaceGreenery(player: IPlayer): boolean {
    return !this.donePlayers.has(player.id) &&
            player.plants >= player.plantsNeededForGreenery &&
            this.board.getAvailableSpacesForGreenery(player).length > 0;
  }

  // Called when a player cannot or chose not to place any more greeneries.
  public playerIsDoneWithGame(player: IPlayer): void {
    this.donePlayers.add(player.id);
    // Go back in to find someone else to play final greeneries.
    this.takeNextFinalGreeneryAction();
  }

  /**
   * Find the next player who might be able to place a final greenery and ask them.
   *
   * If nobody can add a greenery, end the game.
   */
  public /* for testing */ takeNextFinalGreeneryAction(): void {
    for (const player of this.playersPlusMarsBotInGenerationOrder) {
      if (this.donePlayers.has(player.id)) {
        continue;
      }

      if (this.marsBot?.player === player) {
        this.marsBot.hooks.handleFinalGreenery();
        return;
      }

      // You many not place greeneries in solo mode unless you have already won the game
      // (e.g. completed global parameters, reached TR63.)
      if (this.gameMode === 'solo' && !this.isSoloModeWin()) {
        this.log('Final greenery phase is skipped since you did not complete the win condition.', (b) => b.forNotice());
        continue;
      }

      if (this.canPlaceGreenery(player)) {
        this.activePlayer = player;
        this.save();
        player.takeActionForFinalGreenery();
        return;
      } else if (player.getWaitingFor() !== undefined) {
        return;
      } else {
        this.donePlayers.add(player.id);
      }
    }
    this.updatePlayerVPForTheGeneration();
    this.updateGlobalsForTheGeneration();
    this.gotoEndGame();
  }

  private startActionsForPlayer(player: IPlayer) {
    this.activePlayer = player;
    player.actionsTakenThisGame++;
    player.actionsTakenThisRound = 0;

    if (this.marsBot?.hooks.handleStartActions(player)) {
      return;
    }
    player.takeAction();
  }

  /* Logs a global parameter increase, attributed to World Government during the solar phase. */
  private logGlobalParameterIncrease(player: IPlayer, steps: number, icon: string): void {
    if (this.phase === Phase.SOLAR) {
      this.log('${0} (as World Government) +${1} ' + icon, (b) => b.player(player).number(steps));
    } else {
      this.log('${0} +${1} ' + icon, (b) => b.player(player).number(steps));
    }
  }

  public increaseOxygenLevel(player: IPlayer, increments: -2 | -1 | 1 | 2): void {
    if (this.oxygenLevel >= this.max.oxygen) {
      return undefined;
    }

    // PoliticalAgendas Reds P3 && Magnetic Field Stimulation Delays hook
    if (increments < 0) {
      this.oxygenLevel = Math.max(constants.MIN_OXYGEN_LEVEL, this.oxygenLevel + increments);
      return undefined;
    }

    // Literal typing makes |increments| a const
    const steps = Math.min(increments, this.max.oxygen - this.oxygenLevel);
    const newOxygenLevel = this.oxygenLevel + steps;
    this.logGlobalParameterIncrease(player, steps, ':g:oxygen:');

    if (this.phase !== Phase.SOLAR) {
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.OXYGEN, steps);
      player.onGlobalParameterIncrease(GlobalParameter.OXYGEN, steps);
      player.increaseTerraformRating(steps);
    }

    grantGlobalParameterTrackBonuses(player, 'oxygen', this.oxygenLevel, newOxygenLevel);

    this.oxygenLevel = newOxygenLevel;

    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onOxygenChange(this, aresData);
    });
  }

  public getOxygenLevel(): number {
    return this.oxygenLevel;
  }

  public increaseVenusScaleLevel(player: IPlayer, increments: -1 | 1 | 2 | 3): number {
    if (this.venusScaleLevel >= this.max.venus) {
      return 0;
    }

    // PoliticalAgendas Reds P3 hook
    if (increments === -1) {
      this.venusScaleLevel = venusLevelAfterSteps(this.venusScaleLevel, increments);
      return -1;
    }

    // Literal typing makes |increments| a const
    const steps = Math.min(increments, venusStepsBetween(this.venusScaleLevel, this.max.venus));
    const newValue = venusLevelAfterSteps(this.venusScaleLevel, steps);
    this.logGlobalParameterIncrease(player, steps, ':g:venus:');

    grantGlobalParameterTrackBonuses(player, 'venus', this.venusScaleLevel, newValue);

    if (this.phase !== Phase.SOLAR) {
      if (this.gameOptions.altVenusBoard) {
        const minimalBaseline = Math.max(this.venusScaleLevel, constants.ALT_VENUS_MINIMUM_BONUS);
        const maximumBaseline = Math.min(newValue, this.max.venus);
        const standardResourcesGranted = Math.max(venusStepsBetween(minimalBaseline, maximumBaseline), 0);

        const grantWildResource = newValue >= this.max.venus;
        // The second half of this expression removes any increases earlier than 16-to-18.
        if (grantWildResource || standardResourcesGranted > 0) {
          this.defer(new GrantVenusAltTrackBonusDeferred(player, standardResourcesGranted, grantWildResource));
        }
      }
      for (const card of player.playedCards) {
        card.onGlobalParameterIncrease?.(player, GlobalParameter.VENUS, steps);
      }
      if (this.exploitationOfVenusInEffect) {
        player.stock.add(Resource.MEGACREDITS, steps * 2, {log: true, from: {card: CardName.EXPLOITATION_OF_VENUS}});
      }
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.VENUS, steps);
      player.onGlobalParameterIncrease(GlobalParameter.VENUS, steps);
      player.increaseTerraformRating(steps);
    }

    // Check for Aphrodite corporation
    const aphrodite = this.players.find((player) => player.tableau.has(CardName.APHRODITE));
    if (aphrodite !== undefined) {
      aphrodite.stock.add(Resource.MEGACREDITS, 2 * steps, {log: true, from: {card: CardName.APHRODITE}});
    }

    this.venusScaleLevel = newValue;

    return steps;
  }

  public getVenusScaleLevel(): number {
    return this.venusScaleLevel;
  }

  public increaseTemperature(player: IPlayer, increments: -2 | -1 | 1 | 2 | 3): undefined {
    if (this.temperature >= this.max.temperature) {
      return undefined;
    }

    if (increments === -2 || increments === -1) {
      this.temperature = Math.max(constants.MIN_TEMPERATURE, this.temperature + increments * 2);
      return undefined;
    }

    // Literal typing makes |increments| a const
    const steps = Math.min(increments, (this.max.temperature - this.temperature) / 2);
    const newTemperature = this.temperature + steps * 2;
    this.logGlobalParameterIncrease(player, steps, ':g:temp:');

    if (this.phase !== Phase.SOLAR) {
      for (const card of player.playedCards) {
        card.onGlobalParameterIncrease?.(player, GlobalParameter.TEMPERATURE, steps);
      }
      player.onGlobalParameterIncrease(GlobalParameter.TEMPERATURE, steps);
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.TEMPERATURE, steps);
      player.increaseTerraformRating(steps);
    }

    grantGlobalParameterTrackBonuses(player, 'temperature', this.temperature, newTemperature);

    this.temperature = newTemperature;

    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onTemperatureChange(this, aresData);
    });
    UnderworldExpansion.onTemperatureChange(this, steps);
    return undefined;
  }

  public getTemperature(): number {
    return this.temperature;
  }

  public getGeneration(): number {
    return this.generation;
  }

  public getPassedPlayers():Array<Color> {
    const passedPlayersColors: Array<Color> = [];
    this.passedPlayers.forEach((player) => {
      passedPlayersColors.push(this.getPlayerById(player).color);
    });
    return passedPlayersColors;
  }

  // addTile applies to the Mars board, but not the Moon board, see MoonExpansion.addTile for placing
  // a tile on The Moon.
  public addTile(player: IPlayer, space: Space, tile: Tile, options?: {placementBonuses?: boolean}): void {
    // Part 1, basic validation checks.

    // Land claim a player can claim land for themselves
    if (space.player !== undefined && space.player !== player) {
      throw new Error('This space is land claimed by ' + space.player.name);
    }

    if (!MarsBoard.canCover(space, tile)) {
      throw new Error('Selected space is occupied: ' + space.id);
    }

    // Oceans are not subject to Ares adjacency production penalties.
    const subjectToHazardAdjacency = tile.tileType !== TileType.OCEAN;

    AresHandler.ifAres(this, () => {
      AresHandler.assertCanPay(player, space, subjectToHazardAdjacency);
    });

    // Part 2. Collect additional fees.
    // Adjacency costs are before the hellas ocean tile because this is a mandatory cost.
    AresHandler.ifAres(this, () => {
      AresHandler.payAdjacencyAndHazardCosts(player, space, subjectToHazardAdjacency);
    });

    TurmoilHandler.resolveTilePlacementCosts(player);

    // Part 3. Setup for bonuses
    const initialTileType = space.tile?.tileType;
    const coveringExistingTile = space.tile !== undefined;
    const arcadianCommunityBonus = space.player === player && player.tableau.has(CardName.ARCADIAN_COMMUNITIES);

    // Part 4. Place the tile
    this.simpleAddTile(player, space, tile);

    // Part 5. Collect the bonuses
    if (this.phase !== Phase.SOLAR && !player.isMarsBot) {
      if (options?.placementBonuses !== false) {
        this.grantPlacementBonuses(player, space, coveringExistingTile);
      }
      this.grantTilePlacementBonuses(player, space, arcadianCommunityBonus);

      AresHandler.ifAres(this, (aresData) => {
        AresHandler.maybeIncrementMilestones(aresData, player, space, hazardSeverity(initialTileType));
      });

      if (this.gameOptions.boardName === BoardName.HOLLANDIA) {
        const spaces = this.board.spaces.filter(Board.ownedBy(player));
        const [inside, outside] = partition(spaces, ((space) => space.spaceType === SpaceType.DEFLECTION_ZONE));
        player.withinDeflectionZone = inside.length > 0 && outside.length === 0;
      }
    } else if (this.phase === Phase.SOLAR) {
      // This still applies during the solar phase, but only rewards the
      // bonus for tile owners.
      AresHandler.ifAres(this, () => {
        AresHandler.earnAdjacencyBonuses(player, space);
      });
      space.player = undefined;
    }

    // Clear out underworld components.
    UnderworldExpansion.onTilePlaced(this, space);

    this.triggerForAllCards((p, c) => c.onTilePlaced?.(p, player, space, BoardType.MARS));
    if (this.marsBot?.player === player) {
      this.marsBot.hooks.handleTilePlaced(space);
    }

    if (initialTileType !== undefined) {
      AresHandler.ifAres(this, () => {
        AresHandler.grantBonusForRemovingHazard(player, initialTileType);
      });
    }
  }

  public triggerForAllCards(f: (cardOwner: IPlayer, card: ICard) => void) {
    for (const p of this.playersInGenerationOrder) {
      for (const playedCard of p.tableau) {
        f(p, playedCard);
      }
    }
  }

  public grantPlacementBonuses(player: IPlayer, space: Space, coveringExistingTile: boolean = false) {
    if (!coveringExistingTile) {
      this.grantSpaceBonusesAsPlacement(player, space);
    }

    const adjacentOceanCount = this.board.getAdjacentSpaces(space).filter(Board.isOceanSpace).length;
    const oceanAdjacencyBonus = adjacentOceanCount * player.oceanBonus;
    if (oceanAdjacencyBonus > 0) {
      player.stock.add(Resource.MEGACREDITS, oceanAdjacencyBonus);
      this.log('${0} gained ${1}:r:mc: from ${2}:g:ocean:', (b) => b.player(player).number(oceanAdjacencyBonus).number(adjacentOceanCount));
    }
  }

  /**
   * Bonuses that only apply when a tile is actually placed.
   *
   * Mars Nomads moves a token rather than placing a tile, so it collects the placement
   * bonuses above without these.
   */
  private grantTilePlacementBonuses(player: IPlayer, space: Space, arcadianCommunityBonus: boolean) {
    // TODO(kberg): these might not apply for some bonuses, e.g. Frontier Town.
    // https://boardgamegeek.com/thread/3344366/article/44658730#44658730
    AresHandler.ifAres(this, () => {
      AresHandler.earnAdjacencyBonuses(player, space);
    });

    TurmoilHandler.resolveTilePlacementBonuses(player, space.spaceType);

    if (arcadianCommunityBonus) {
      this.defer(new GainResourcesDeferred(player, Resource.MEGACREDITS, {count: 3}));
    }

    if (space.undergroundResources === 'place6mc') {
      this.defer(new GainResourcesDeferred(player, Resource.MEGACREDITS, {count: 6}));
    }
  }

  public simpleAddTile(player: IPlayer, space: Space, tile: Tile) {
    space.tile = tile;
    if (tile.tileType === TileType.OCEAN) {
      space.player = undefined;
    } else {
      space.player = player;
    }
    LogHelper.logTilePlacement(player, space, tile.tileType);
  }

  public grantSpaceBonuses(player: IPlayer, space: Space, onStandardResource?: (resource: Resource) => void) {
    const bonuses = MultiSet.from(space.bonus);
    bonuses.forEachMultiplicity((count: number, bonus: SpaceBonus) => {
      this.grantSpaceBonus(player, bonus, count, onStandardResource);
    });
  }

  public grantSpaceBonusesAsPlacement(player: IPlayer, space: Space) {
    this.grantSpaceBonuses(player, space, (resource) => {
      this.triggerForAllCards((p, c) => c.onStandardResourcePlacementBonus?.(p, player, space, resource));
    });
  }

  public grantSpaceBonus(player: IPlayer, spaceBonus: SpaceBonus, count: number = 1, onStandardResource?: (resource: Resource) => void) {
    switch (spaceBonus) {
    case SpaceBonus.DRAW_CARD:
      player.drawCard(count);
      break;
    case SpaceBonus.PLANT:
      player.stock.add(Resource.PLANTS, count, {log: true});
      break;
    case SpaceBonus.STEEL:
      player.stock.add(Resource.STEEL, count, {log: true});
      break;
    case SpaceBonus.TITANIUM:
      player.stock.add(Resource.TITANIUM, count, {log: true});
      break;
    case SpaceBonus.HEAT:
      player.stock.add(Resource.HEAT, count, {log: true});
      break;
    case SpaceBonus.OCEAN:
      // Hellas special requirements ocean tile
      // Paid even when all oceans are placed. https://boardgamegeek.com/thread/1705209/article/30001005#30001005
      this.defer(new SelectPaymentDeferred(player, constants.HELLAS_BONUS_OCEAN_COST, {title: 'Select how to pay for placement bonus ocean'}))
        .andThen(() => {
          this.defer(new PlaceOceanTile(player, {title: 'Select space for ocean from placement bonus'}));
          return undefined;
        });
      break;
    case SpaceBonus.MICROBE:
      this.defer(new AddResourcesToCard(player, CardResource.MICROBE, {count: count}));
      break;
    case SpaceBonus.ANIMAL:
      this.defer(new AddResourcesToCard(player, CardResource.ANIMAL, {count: count}));
      break;
    case SpaceBonus.DATA:
      this.defer(new AddResourcesToCard(player, CardResource.DATA, {count: count}));
      break;
    case SpaceBonus.ENERGY_PRODUCTION:
      player.production.add(Resource.ENERGY, count, {log: true});
      break;
    case SpaceBonus.SCIENCE:
      this.defer(new AddResourcesToCard(player, CardResource.SCIENCE, {count: count}));
      break;
    case SpaceBonus.TEMPERATURE:
      // Paid even when the temperature is maxed out, like the ocean above.
      this.defer(new SelectPaymentDeferred(
        player,
        constants.VASTITAS_BOREALIS_NOVA_BONUS_TEMPERATURE_COST,
        {title: 'Select how to pay for placement bonus temperature'}))
        .andThen(() => this.increaseTemperature(player, 1));
      break;
    case SpaceBonus.ENERGY:
      player.stock.add(Resource.ENERGY, count, {log: true});
      break;
    case SpaceBonus.ASTEROID:
      this.defer(new AddResourcesToCard(player, CardResource.ASTEROID, {count: count}));
      break;
    case SpaceBonus.DELEGATE:
      if (this.turmoil) {
        this.defer(new SendDelegateToArea(player, undefined, {count}));
      }
      break;
    case SpaceBonus.COLONY:
      this.defer(new SelectPaymentDeferred(
        player,
        constants.TERRA_CIMMERIA_COLONY_COST,
        {title: 'Select how to pay for building a colony'}))
        .andThen(() => this.defer(new BuildColony(player)));
      break;
    case SpaceBonus.STANDARD_RESOURCE: {
      const gainStandardResource = (resource: Resource) => {
        player.stock.add(resource, 1, {log: true});
        onStandardResource?.(resource);
        return undefined;
      };
      if (player.lastCardPlayed) {
        const lastCardPlayed = player.tableau.get(player.lastCardPlayed);
        // Mining cards treat this bonus as the steel or titanium production the player chose.
        if (lastCardPlayed instanceof MiningCard) {
          const miningResource = lastCardPlayed.bonusResource?.[0];
          if (miningResource !== undefined) {
            gainStandardResource(miningResource);
            break;
          }
        }
      }

      // A space has this bonus at most once. If one ever has more, use SelectResources (see Philares).
      player.defer(new SelectResource('Select a standard resource to gain')
        .andThen(gainStandardResource));
      break;
    }
    default:
      throw new Error('Unhandled space bonus ' + spaceBonus + '. Report this exact error, please.');
    }
  }

  public addGreenery(
    player: IPlayer, space: Space,
    shouldRaiseOxygen: boolean = true): undefined {
    this.addTile(player, space, {
      tileType: TileType.GREENERY,
    });
    // Turmoil Greens ruling policy
    PartyHooks.applyGreensRulingPolicy(player, space);

    if (shouldRaiseOxygen) {
      this.increaseOxygenLevel(player, 1);
    }
    return undefined;
  }

  public addCity(
    player: IPlayer, space: Space,
    cardName: CardName | undefined = undefined): void {
    this.addTile(player, space, {
      tileType: TileType.CITY,
      card: cardName,
    });
  }

  public canAddOcean(): boolean {
    return this.board.getOceanSpaces().length < this.max.oceans;
  }

  public canRemoveOcean(): boolean {
    const count = this.board.getOceanSpaces().length;
    return count > 0 && count < this.max.oceans;
  }

  public addOcean(player: IPlayer, space: Space): void {
    if (this.canAddOcean() === false) {
      return;
    }

    this.addTile(player, space, {tileType: TileType.OCEAN});

    if (this.phase !== Phase.SOLAR) {
      TurmoilHandler.onGlobalParameterIncrease(player, GlobalParameter.OCEANS);
      player.onGlobalParameterIncrease(GlobalParameter.OCEANS, 1);
      player.increaseTerraformRating();
    }
    AresHandler.ifAres(this, (aresData) => {
      AresHandler.onOceanPlaced(aresData, player);
    });
  }

  public removeTile(spaceId: SpaceId): void {
    const space = this.board.getSpaceOrThrow(spaceId);
    space.tile = undefined;
    space.player = undefined;
  }

  /**
   * Returns the Player holding this card, or throws.
   */
  public getCardPlayerOrThrow(name: CardName): IPlayer {
    const player = this.getCardPlayerOrUndefined(name);
    if (player === undefined) {
      throw new Error(`No player has played ${name}`);
    }
    return player;
  }

  /**
   * Returns the Player holding this card, or returns undefined.
   */
  public getCardPlayerOrUndefined(name: CardName): IPlayer | undefined {
    return this.players.find((player) => player.tableau.has(name));
  }

  private potentiallyChangeFirstPlayer() {
    for (const player of this.players) {
      // Check cards player has in hand
      for (const card of [...player.preludeCardsInHand, ...player.cardsInHand]) {
        if (card.name === CardName.THE_NEW_SPACE_RACE) {
          this.log(
            '${0} has ${1}, which is played before any other Prelude and makes them first player.',
            (b) => b.player(player).card(card));
          player.playCard(card);
        }
      }
    }
  }

  private computeStandardProjects(): Array<IStandardProjectCard> {
    const gameOptions = this.gameOptions;
    return new GameCards(gameOptions)
      .getStandardProjects()
      .filter((card) => {
        switch (card.name) {
        // sell patents is not displayed as a card
        case CardName.SELL_PATENTS_STANDARD_PROJECT:
          return false;
          // For buffer gas, show ONLY IF in solo AND 63TR mode
        case CardName.BUFFER_GAS_STANDARD_PROJECT:
          return this.gameMode === 'solo' && gameOptions.soloTR;
        case CardName.AIR_SCRAPPING_STANDARD_PROJECT:
          return gameOptions.altVenusBoard === false;
        case CardName.AIR_SCRAPPING_STANDARD_PROJECT_VARIANT:
          return gameOptions.altVenusBoard === true;
        case CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_2:
        case CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_2:
        case CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_2:
          return gameOptions.moonStandardProjectVariant === true;
        case CardName.MOON_HABITAT_STANDARD_PROJECT_VARIANT_1:
        case CardName.MOON_MINE_STANDARD_PROJECT_VARIANT_1:
        case CardName.MOON_ROAD_STANDARD_PROJECT_VARIANT_1:
          return gameOptions.moonStandardProjectVariant1 === true;
        case CardName.EXCAVATE_STANDARD_PROJECT:
          return gameOptions.expansions.underworld === true;
        case CardName.COLLUSION_STANDARD_PROJECT:
          return gameOptions.expansions.underworld === true && gameOptions.expansions.turmoil === true;
        default:
          return true;
        }
      })
      .toSorted(byKey('cost'));
  }

  public log(message: string, f?: (builder: LogMessageBuilder) => void, options?: {reservedFor?: IPlayer}) {
    const builder = new LogMessageBuilder(message);
    f?.(builder);
    const logMessage = builder.build();
    logMessage.playerId = options?.reservedFor?.id;
    this.gameLog.push(logMessage);
    this.gameAge++;
  }

  public discardForCost(cardCount: number, toPlace?: TileType) {
    // This method uses drawNOrThrow, which means if there are really no more cards, it breaks the game.
    // I predict it will be an exceedingly rare problem.
    const cards = this.projectDeck.drawNOrThrow(this, cardCount);
    this.projectDeck.discard(...cards);
    const cost = sum(cards.map((card) => card.cost));
    if (toPlace !== undefined) {
      this.log('Drew and discarded ${0} to place a ${1}', (b) => b.cards(cards, {cost: true}).tileType(toPlace));
    } else {
      this.log('Drew and discarded ${0}', (b) => b.cards(cards, {cost: true}));
    }
    return cost;
  }

  public expectedPurgeTimeMs(): number {
    if (this.createdTime.getTime() === 0) {
      return 0;
    }
    const days = stringToNumber(process.env.MAX_GAME_DAYS, 10);
    return addDays(this.createdTime, days).getTime();
  }

  public static deserialize(d: SerializedGame): Game {
    const gameOptions = d.gameOptions;
    gameOptions.boardName = normalizeBoardName(gameOptions.boardName);
    if (gameOptions.escapeVelocity !== undefined) {
      gameOptions.escapeVelocity = sanitizeEscapeVelocityOptions(gameOptions.escapeVelocity);
    }
    // TODO(kberg): Remove after 2027-02-01
    // Older games store the boolean showOtherPlayersVP instead of showVP.
    const legacyOptions: GameOptions & {showOtherPlayersVP?: boolean} = gameOptions;
    if (!isShowVP(legacyOptions.showVP)) {
      gameOptions.showVP = showVPFromLegacy(legacyOptions.showOtherPlayersVP);
    }
    delete legacyOptions.showOtherPlayersVP;
    // TODO(kberg): Remove after 2027-02-01
    // Older games store automa as a boolean, or lack it.
    const automa: AutomaOptions | boolean | undefined = gameOptions.automa;
    if (automa === undefined || typeof automa === 'boolean') {
      gameOptions.automa = {enabled: automa === true, difficulty: Difficulty.NORMAL};
    }
    const players = d.players.map((element) => Player.deserialize(element));
    const marsBotPlayer = d.automaState === undefined ? undefined : Player.deserialize(d.automaState.player);
    const board = GameSetup.deserializeBoard(marsBotPlayer === undefined ? players : [...players, marsBotPlayer], gameOptions, d);

    let rng: GameRandom;
    if (d.rng !== undefined) {
      rng = deserializeRandom(d.rng);
    } else if (d.seed !== undefined) {
      // TODO(ignac8): Remove the SeededRandom fallback for old saves after 2027-01-01.
      rng = new SeededRandom(d.seed, d.currentSeed);
    } else {
      throw new Error(`Game ${d.id} has neither rng nor seed`);
    }

    const projectDeck = ProjectDeck.deserialize(d.projectDeck, rng);
    const corporationDeck = CorporationDeck.deserialize(d.corporationDeck, rng);
    const preludeDeck = PreludeDeck.deserialize(d.preludeDeck, rng);

    const ceoDeck = CeoDeck.deserialize(d.ceoDeck, rng);

    const game = new Game(d.id, d.name, players, marsBotPlayer, d.first, d.activePlayer, d.spectatorId, gameOptions, rng, board, projectDeck, corporationDeck, preludeDeck, ceoDeck, d.tags);
    game.resettable = true;
    game.spectatorId = d.spectatorId;
    game.createdTime = new Date(d.createdTimeMs);

    const milestones: Array<IMilestone> = [];
    d.milestones.forEach((milestoneName) => {
      milestoneName = maybeRenamedMilestone(milestoneName);
      const milestone = milestoneManifest.create(milestoneName);
      if (milestone !== undefined) {
        milestones.push(milestone);
      }
    });

    game.milestones = milestones;
    game.claimedMilestones = deserializeClaimedMilestones(d.claimedMilestones, game.playersPlusMarsBot, milestones);

    const awards: Array<IAward> = [];
    d.awards.forEach((awardName) => {
      awardName = maybeRenamedAward(awardName);
      const award = awardManifest.create(awardName);
      if (award !== undefined) {
        awards.push(award);
      }
    });

    game.awards = awards;
    game.fundedAwards = deserializeFundedAwards(d.fundedAwards, game.playersPlusMarsBot, awards);

    if (gameOptions.expansions.ares) {
      game.aresData = d.aresData;
    }
    // Reload colonies elements if needed
    if (gameOptions.expansions.colonies) {
      game.colonies = ColonyDeserializer.deserializeAndFilter(d.colonies);
      const colonyDealer = new ColonyDealer(rng, gameOptions);
      colonyDealer.restore(game.colonies);
      game.discardedColonies = colonyDealer.discardedColonies;
    }

    // Reload turmoil elements if needed
    if (d.turmoil && gameOptions.expansions.turmoil) {
      game.turmoil = Turmoil.deserialize(d.turmoil, game.playersPlusMarsBot, game.rng);
    }

    // Reload moon elements if needed
    if (d.moonData !== undefined && gameOptions.expansions.moon === true) {
      game.moonData = MoonData.deserialize(d.moonData, players);
    }

    if (d.pathfindersData !== undefined && gameOptions.expansions.pathfinders === true) {
      game.pathfindersData = PathfindersData.deserialize(d.pathfindersData);
    }

    if (d.underworldData !== undefined) {
      game.underworldData = d.underworldData;
    }
    game.passedPlayers = new Set<PlayerId>(d.passedPlayers);
    game.donePlayers = new Set<PlayerId>(d.donePlayers);
    game.researchedPlayers = new Set<PlayerId>(d.researchedPlayers);

    game.lastSaveId = d.lastSaveId;
    game.clonedGamedId = d.clonedGamedId;
    game.gameAge = d.gameAge;
    game.gameLog = d.gameLog;
    game.generation = d.generation;
    game.phase = d.phase;
    game.oxygenLevel = d.oxygenLevel;
    game.undoCount = d.undoCount ?? 0;
    game.temperature = d.temperature;
    game.venusScaleLevel = d.venusScaleLevel;
    if (d.automaState !== undefined) {
      game.marsBot = AutomaGameSetup.deserialize(d.automaState, game);
    }
    game.activePlayer = game.getPlayerById(d.activePlayer);
    game.draftRound = d.draftRound;
    game.initialDraftIteration = d.initialDraftIteration;
    game.someoneHasRemovedOtherPlayersPlants = d.someoneHasRemovedOtherPlayersPlants;
    game.syndicatePirateRaider = d.syndicatePirateRaider;
    game.gagarinBase = d.gagarinBase;
    // TODO(kberg): Remove after 2028-01-01
    // Cathedrals can sit on space colony cities, whose ids used to lack the leading 'c'.
    game.stJosephCathedrals = d.stJosephCathedrals.map((id) => board.spaces.some((space) => space.id === id) ? id : `c${id}` as SpaceId);
    game.nomadSpace = d.nomadSpace;
    game.tradeEmbargo = d.tradeEmbargo ?? false;
    game.beholdTheEmperor = d.beholdTheEmperor ?? false;
    game.globalsPerGeneration = d.globalsPerGeneration;
    game.verminInEffect = d.verminInEffect;
    game.exploitationOfVenusInEffect = d.exploitationOfVenusInEffect;
    // Still in Draft or Research of generation 1
    if (game.generation === 1 && players.some((p) => p.playedCards.filter(isICorporationCard).length === 0)) {
      if (game.phase === Phase.INITIALDRAFTING) {
        switch (game.initialDraftIteration) {
        case 1:
        case 2:
          newInitialDraft(game).restoreDraft();
          break;
        case 3:
          newPreludeDraft(game).restoreDraft();
          break;
        case 4:
          newCEOsDraft(game).restoreDraft();
        }
      } else {
        game.gotoInitialResearchPhase();
      }
    } else if (game.phase === Phase.DRAFTING) {
      newStandardDraft(game).restoreDraft();
    } else if (game.phase === Phase.RESEARCH) {
      game.gotoResearchPhase();
    } else if (game.phase === Phase.PRODUCTION) {
      if (game.gameIsOver() && game.isDoneWithFinalProduction()) {
        game.takeNextFinalGreeneryAction();
      }
    } else if (game.phase === Phase.END) {
      // There's nowhere that we need to go for end game.
    } else {
      // We should be in ACTION phase, let's prompt the active player for actions
      game.activePlayer.takeAction();
    }

    if (game.phase === Phase.END) {
      GameLoader.getInstance().mark(game.id);
    }
    return game;
  }

  public logIllegalState(description: string, metadata: {}) {
    const gameMetadata = {
      gameId: this.id,
      lastSaveId: this.lastSaveId,
      logAge: this.gameLog.length,
      currentPlayer: this.activePlayer.id,

      metadata: metadata,
    };
    console.warn('Illegal state: ' + description, JSON.stringify(gameMetadata, null, ' '));
  }

  public getActionCount() {
    return sum(this.players.map((p) => p.actionsTakenThisGame));
  }
}
