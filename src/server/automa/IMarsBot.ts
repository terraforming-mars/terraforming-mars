import {BonusCardName} from '@/common/automa/BonusCardName';
import {Difficulty} from '@/common/automa/AutomaTypes';
import {GlobalParameter} from '../../common/GlobalParameter';
import {Tag} from '../../common/cards/Tag';
import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {IProjectCard} from '../cards/IProjectCard';
import {IAward} from '../awards/IAward';
import {MarsBotBoard} from './MarsBotBoard';
import {MarsBotBonusDeck} from './MarsBotBonusDeck';
import {Space} from '../boards/Space';
import {MarsBotShippingBoard} from './colonies/MarsBotShippingBoard';
import {MarsBotColonyPlacer} from './colonies/MarsBotColonyPlacer';

/** The bot as corp handlers see it, implemented by the bot manager. */
export interface IMarsBot {
  readonly game: IGame;
  /** The neutral player that holds the bot's terraform rating and owns its tiles. */
  readonly player: IPlayer;
  /** The human opponent. */
  readonly humanPlayer: IPlayer;
  readonly marsBotBoard: MarsBotBoard;
  /** The bonus card the bot's corp returns to its action deck every generation. Undefined without one. */
  readonly actionDeckBonusCard: BonusCardName | undefined;
  /** True when the bot's corp puts its own card in Party Politics' place in the action deck. */
  readonly replacesPartyPolitics: boolean;

  /** The bot's M€ pool. */
  megacredits: number;
  /** The game's difficulty level. */
  readonly difficulty: Difficulty;
  /** The M€ a Failed Action pays at the game's difficulty. */
  readonly failedActionMc: number;
  /** M€ that Government Intervention lets the bot keep. Undefined outside Government Intervention. */
  mcKeptThroughIntervention: number | undefined;
  /** Floaters in the bot's floater pool, which it uses with Venus Next. */
  readonly floaters: number;
  /** Project cards the bot has drawn and resolved, in the order it played them. */
  readonly playedProjectCards: ReadonlyArray<IProjectCard>;
  /** How many times the bot has raised the temperature. */
  readonly temperatureRaises: number;
  /** The space holding the bot's Neural Instance tile. Undefined until it places one. */
  readonly neuralInstanceSpace: Space | undefined;
  /** The VP the bot's corp adds to its score at the end of the game. */
  corpVictoryPoints(): number;
  /** How many bonus cards have been destroyed while the bot resolved them. */
  readonly destroyedBonusCards: number;
  /** The bot's Shipping Board, where its colonies and trades store their resources (rulebook C, p.5). */
  readonly shippingBoard: MarsBotShippingBoard;
  /** Builds the bot's colonies and adds colony tiles to the game (rulebook C, p.4-5). */
  readonly colonyPlacer: MarsBotColonyPlacer;
  /**
   * Adds floaters to the bot's floater pool with Venus Next.
   *
   * With Colonies and without Venus Next they go to its Titan storage area instead (rulebook C, p.4-5).
   */
  addFloaters(count: number): void;
  /**
   * Removes floaters from where `addFloaters` puts them.
   *
   * Throws when fewer than `count` are there.
   */
  spendFloaters(count: number): void;

  gainMc(amount: number): void;
  /** Raises the bot's TR by `steps`, or lowers it when `steps` is negative. */
  raiseTR(steps: number): void;
  /** Advances a track and resolves the space it reaches. Does nothing once the game has ended. */
  advanceTrack(trackIndex: number): void;
  /**
   * Advances a track for a bonus card, like `advanceTrack`.
   *
   * A maxed track stays put, and the bot takes no Failed Action: a bonus card that can't resolve has
   * no effect (rulebook A p.5; BGG 3599965, 3623553).
   */
  maybeAdvanceTrack(trackIndex: number): void;
  /** Takes up to `amount` M€ from the bot, stopping at zero, and returns how much it lost. */
  loseMc(amount: number): number;
  /**
   * Advances the track that carries `tag` and tells the player's cards about the tag.
   *
   * Returns false when no track carries `tag`.
   */
  advanceTrackOfTag(tag: Tag): boolean;
  /**
   * Called when a bot track advances for `tag`.
   *
   * The player's cards see it as if the bot played a card with that tag.
   */
  onTagAdvance(tag: Tag): void;

  /**
   * Draws the top project card and resolves it as a bot action. The deck reshuffles its
   * discard pile when it runs out, so the bot does nothing only when both piles are empty, or
   * once the game has ended.
   */
  maybeDrawAndResolveProjectCard(): void;
  /** Draws and resolves a project card like `maybeDrawAndResolveProjectCard`, but only the card's first tag resolves. */
  maybeDrawAndResolveProjectCardFirstTagOnly(): void;
  /** Plays `card` for the bot: it goes to the played pile and its tags advance the bot's tracks. */
  resolveProjectCard(card: IProjectCard): void;
  /** Places the bot's Neural Instance tile on `space` and pays the bot its placement M€. */
  placeNeuralInstance(space: Space): void;
  /** The bot's score in `award` as it compares itself with the player, its difficulty's handicap and its corp's bonus included. */
  awardValue(award: IAward): number;
  /**
   * Draws the top bonus card and resolves it. Does nothing when both bonus piles are empty, or
   * once the game has ended.
   */
  maybeDrawAndResolveBonusCard(): void;
  /** Draws the top bonus card and shuffles it into the action deck. Does nothing when both bonus piles are empty. */
  maybeMoveBonusCardToActionDeck(): void;

  /**
   * Takes the bonus card dealt at setup out of the action deck and shuffles it back into the bonus
   * deck's draw pile. The expansion cards set aside for the action deck stay (UNMI, C12).
   */
  returnSetupBonusCardToBonusDeck(): void;

  /** Draws project cards and shuffles them into the bot's action deck. */
  drawProjectCardsToActionDeck(count: number): void;
  /**
   * Shuffles a bonus card into the action deck, pulling it from the bonus deck when present.
   *
   * Does nothing when the action deck already holds it.
   */
  addBonusCardToActionDeck(bonusCardName: BonusCardName): void;
  /** Shuffles a bonus card into the bonus deck's draw pile. */
  addBonusCardToBonusDeck(bonusCardName: BonusCardName): void;
  /** Puts a bonus card at the bottom of the bonus deck's draw pile. */
  addBonusCardToBottomOfBonusDeck(bonusCardName: BonusCardName): void;
  /**
   * Reveals project cards until `count` of them carry `tag`, and shuffles those into the bonus deck.
   *
   * The other revealed cards are discarded.
   */
  addProjectCardsToBonusDeck(tag: Tag, count: number): void;
  /**
   * Removes a bonus card from the bonus deck and from the action deck, for a corp's setup. When it
   * was the bonus card dealt at setup, the bonus deck deals a replacement into the action deck.
   */
  removeBonusCard(bonusCardName: BonusCardName): void;
  /** Resolves a bonus card's effect right away, outside the action deck. The card is not discarded. */
  resolveBonusCard(bonusCardName: BonusCardName): void;
  /**
   * Discards the project card with the fewest tags from the bot's action deck, the first one on a tie.
   *
   * Bonus cards are never chosen: with no project card in the action deck nothing is discarded.
   */
  maybeDiscardProjectCardWithFewestTags(): void;

  /**
   * Claims the milestone the bot's milestone track action would claim. Returns false, without
   * taking a Failed Action, when the bot cannot claim one.
   */
  maybeClaimMilestone(): boolean;
  /**
   * Funds the award the bot's award track action would fund. Returns false, without taking a
   * Failed Action, when the bot cannot fund one.
   */
  maybeFundAward(): boolean;
  /** Tells the bot's corp that the bot resolved `tag`, on a project card or as one of the corp's starting tags. */
  notifyTagResolved(tag: Tag): void;
  /** Tells the bot's corp that the bot resolved `card`. */
  notifyProjectCardResolved(card: IProjectCard): void;
  /**
   * Resolves the cube on space `position` of the track `trackIndex`, which the bot's track just reached.
   *
   * True when a corp cube replaced the icon printed on that space, which then stays unresolved.
   */
  triggerTrackCube(trackIndex: number, position: number): boolean;
  /** Tells the bot's corp that space `position` of the track `trackIndex` finished resolving, its icon included. */
  notifyTrackSpaceResolved(trackIndex: number, position: number): void;
  /** Tells the bot's corp that the bot took a Failed Action, after it gained its M€ for it. */
  notifyFailedAction(): void;

  /**
   * Raises the temperature for a corp effect. The steps it actually moves count toward
   * `temperatureRaises`. Unlike a track icon, a maxed temperature does nothing, with no Failed Action.
   */
  raiseTemperature(steps: 1 | 2): void;
  /** Asks the bot's corp whether it cancels this raise of `parameter` (Pristar). True means the parameter stays put. */
  interceptsParameterRaise(parameter: GlobalParameter): boolean;
  /** True while Government Intervention raises Venus: the raise's bonuses and the colony it earns pay the bot no M€. */
  bonusMcBlocked: boolean;
  /**
   * Raises the global parameter furthest from completion, for the bonus card `bonusCardName`.
   *
   * Distance counts steps remaining (a temperature step is 2 degrees), and a tie goes to oxygen, then
   * oceans, then temperature. With `allowCorpIntercept` false, no corp may cancel the raise. Returns
   * false when every parameter is already complete.
   */
  advanceFurthestParameter(bonusCardName: BonusCardName, allowCorpIntercept?: boolean): boolean;
  /**
   * Places a greenery for the bot on a space that `filter` accepts, raising the oxygen.
   *
   * Returns false, with no Failed Action, when no such space is left.
   */
  maybePlaceGreenery(filter?: (space: Space) => boolean): boolean;
  /** Runs `action` and takes back any TR it gave the bot (Government Intervention). */
  withoutTRGain(action: () => void): void;
  /**
   * Runs `action` and takes back any TR or M€ it gave the bot (Government Intervention).
   *
   * M€ that Lakefront Resorts' advance brings in stays (rulebook B, p.4).
   */
  withoutTRorMcGain(action: () => void): void;
  placeOcean(): void;
  placeCity(): void;
  placeGreenery(): void;
  /**
   * Discards the top project card and returns the option its cost counts to (rulebook A, p.9; rulebook C, p.4).
   *
   * The count starts at 1 on the first option and wraps around, so a card that costs 0 picks the last one.
   * With no project card left anywhere, it picks at random.
   * `options` must not be empty.
   */
  breakTie<T>(options: ReadonlyArray<T>): T;
  /** Places a colony on a randomly selected eligible tile (rulebook C, p.4). Returns true if placed. */
  maybePlaceRandomColony(): boolean;
  /** True when a colony tile has room for MarsBot. */
  canPlaceColony(): boolean;
  /** Tells the bot's corp that a colony was built, by the bot or by the player (Poseidon). */
  notifyColonyPlaced(): void;
  /** Takes the bot's player marker off `space`. True when the space had one. */
  removeMarker(space: Space): boolean;
  /** The bot's bonus deck. */
  readonly bonusDeck: MarsBotBonusDeck;
  /** Puts one of the bot's player markers on `space`, which reserves the space for the bot. */
  placeMarker(space: Space): void;
  /** Takes `card` off the bot's played pile. */
  removePlayedProjectCard(card: IProjectCard): void;
  /**
   * Trades with the colony the bot picks, for the bonus card `bonusCardName` (rulebook C, p.5).
   *
   * Does nothing, with no Failed Action, when no colony can be traded with or the bot has no M€ to pay.
   */
  maybeTrade(bonusCardName: BonusCardName): void;

  /** Reads a corp-specific counter, which is serialized with the bot. A missing key reads as 0. */
  getCorpState(key: string): number;
  setCorpState(key: string, value: number): void;
}
