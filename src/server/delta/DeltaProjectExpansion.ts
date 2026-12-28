import {IGame} from '../IGame';
import {IPlayer} from '../IPlayer';
import {DeltaProjectPlayerModel} from '../../common/models/DeltaProjectPlayerModel';
import {CardName} from '../../common/cards/CardName';
import {Tag} from '../../common/cards/Tag';
import {Resource} from '../../common/Resource';
import {SelectOption} from '../inputs/SelectOption';
import {SelectCard} from '../inputs/SelectCard';
import {OrOptions} from '../inputs/OrOptions';
import {VictoryPointsBreakdownBuilder} from '../game/VictoryPointsBreakdownBuilder';
import {DrawCards} from '../deferredActions/DrawCards';
import {AddResourcesToCard} from '../deferredActions/AddResourcesToCard';
import {CardResource} from '../../common/CardResource';
import {IActionCard, ICard, isIActionCard, isIHasCheckLoops} from '../cards/ICard';

/**
 * The ordered tags for each track position (1-indexed).
 * Position 0 is the starting position (no tag).
 * Positions 10 and 11 are the 2VP and 5VP spots (no tag requirement).
 */
export const DELTA_TRACK_TAGS: ReadonlyArray<Tag | undefined> = [
  undefined,     // 0: start
  Tag.BUILDING,  // 1
  Tag.POWER,     // 2
  Tag.EARTH,     // 3
  Tag.SPACE,     // 4
  Tag.SCIENCE,   // 5
  Tag.PLANT,     // 6
  Tag.MICROBE,   // 7
  Tag.JOVIAN,    // 8
  Tag.ANIMAL,    // 9
  undefined,     // 10: 2VP
  undefined,     // 11: 5VP
] as const;

export const VP2_POSITION = 10;
export const VP5_POSITION = 11;

export const MAX_TRACK_POSITION = DELTA_TRACK_TAGS.length - 1; // 11 (positions 0–11)

type AdvanceOptions = {
  energyCost?: number;
  tagWaivers?: number;
};

export class DeltaProjectExpansion {
  private constructor() {}

  private static getProgress(player: IPlayer): DeltaProjectPlayerModel {
    if (player.deltaProjectData === undefined) {
      throw new Error('No Delta Project progress for player ' + player.color);
    }
    return player.deltaProjectData;
  }

  // True if another player (not `excludePlayer`) occupies this track position.
  private static hasOtherPlayerAtPosition(game: IGame, position: number, excludePlayer: IPlayer): boolean {
    for (const p of game.players) {
      if (p === excludePlayer) {
        continue;
      }
      if (p.deltaProjectData?.position === position) {
        return true;
      }
    }
    return false;
  }

  private static canReachPosition(player: IPlayer, targetPos: number, tagWaivers: number): boolean {
    let missing = 0;
    for (let pos = 1; pos <= Math.min(targetPos, 9); pos++) {
      const tag = DELTA_TRACK_TAGS[pos];
      if (tag !== undefined && player.tags.count(tag, 'raw') === 0) {
        missing++;
      }
    }
    return missing <= player.tags.count(Tag.WILD, 'raw') + tagWaivers;
  }

  public static canAdvance(player: IPlayer, steps: number, options: AdvanceOptions = {}): boolean {
    const progress = player.deltaProjectData;
    const {energyCost = steps, tagWaivers = 0} = options;
    if (progress === undefined || !Number.isInteger(steps) || steps < 1 || player.energy < energyCost) {
      return false;
    }

    const destination = progress.position + steps;
    if (destination > MAX_TRACK_POSITION || !DeltaProjectExpansion.canReachPosition(player, destination, tagWaivers)) {
      return false;
    }

    return (destination !== VP2_POSITION && destination !== VP5_POSITION) ||
      !DeltaProjectExpansion.hasOtherPlayerAtPosition(player.game, destination, player);
  }

  /**
   * Returns the allowed values for `advance(player, steps)` from the current position: each array
   * element is one legal `steps` argument (energy spent equals steps; landing passes tag checks and VP occupancy).
   * For example `[1, 2, 3]` when several jump sizes work, or `[2]` when only a two-step jump ends on a legal space.
   * Returns an empty array when no advance is possible.
   */
  public static getValidAdvanceSteps(player: IPlayer): ReadonlyArray<number> {
    const progress = DeltaProjectExpansion.getProgress(player);
    const currentPos = progress.position;

    const result: number[] = [];
    const maxByEnergy = Math.min(player.energy, MAX_TRACK_POSITION - currentPos);

    for (let steps = 1; steps <= maxByEnergy; steps++) {
      if (DeltaProjectExpansion.canAdvance(player, steps)) {
        result.push(steps);
      }
    }
    return result;
  }

  /**
   * Highest legal step count. Not every integer 1..maxSteps is valid when VP
   * spaces are blocked (use {@link DeltaProjectExpansion.getValidAdvanceSteps} for the full list).
   * Returns 0 when no advance is possible.
   *
   * Constraints:
   * - Must have the required tag (raw, without wilds) for each step, OR use a wild tag.
   * - Each wild tag covers exactly one missing tag.
   * - Must have enough energy (1 per step).
   * - Cannot land on position VP spots if another player already occupies that position.
   * - Cannot move beyond position 11 (5VP).
   */
  public static maxSteps(player: IPlayer): number {
    const steps = DeltaProjectExpansion.getValidAdvanceSteps(player);
    return steps.length === 0 ? 0 : Math.max(...steps);
  }

  public static advance(player: IPlayer, steps: number, options: AdvanceOptions = {}): void {
    if (!DeltaProjectExpansion.canAdvance(player, steps, options)) {
      throw new Error(`Invalid Delta Project advance: ${String(steps)} step(s)`);
    }

    const progress = DeltaProjectExpansion.getProgress(player);
    const newPos = progress.position + steps;
    const energyCost = options.energyCost ?? steps;

    player.stock.deduct(Resource.ENERGY, energyCost);
    progress.position = newPos;

    if (energyCost === 0) {
      player.game.log('${0} advanced on the Delta Project track for free', (b) => b.player(player));
    } else {
      player.game.log('${0} spent ${1}:r:energy: to advance on the Delta Project track', (b) => b.player(player).number(energyCost));
    }

    DeltaProjectExpansion.resolveReward(player, newPos);
    player.game.triggerForAllCards((owner, card) => card.onDeltaProjectAdvance?.(owner, player, steps));
  }

  public static resolveReward(player: IPlayer, position: number): void {
    // Positions 10/11 (VP spots) have no additional reward beyond VP claiming.
    switch (DELTA_TRACK_TAGS[position]) {
    case Tag.BUILDING: // Choose 2 steel or 2 plants
      player.defer(() => new OrOptions(
        new SelectOption('Gain 2 steel', 'Gain steel').andThen(() => {
          player.stock.add(Resource.STEEL, 2, {log: true, from: {card: CardName.DELTA_PROJECT}});
          return undefined;
        }),
        new SelectOption('Gain 2 plants', 'Gain plants').andThen(() => {
          player.stock.add(Resource.PLANTS, 2, {log: true, from: {card: CardName.DELTA_PROJECT}});
          return undefined;
        }),
      ));
      break;

    case Tag.POWER: // Choose +1 energy production or +1 heat production
      player.defer(() => new OrOptions(
        new SelectOption('Increase energy production 1 step', 'Increase').andThen(() => {
          player.production.add(Resource.ENERGY, 1, {log: true, from: {card: CardName.DELTA_PROJECT}});
          return undefined;
        }),
        new SelectOption('Increase heat production 1 step', 'Increase').andThen(() => {
          player.production.add(Resource.HEAT, 1, {log: true, from: {card: CardName.DELTA_PROJECT}});
          return undefined;
        }),
      ));
      break;

    case Tag.EARTH: // +2 MC production
      player.production.add(Resource.MEGACREDITS, 2, {log: true, from: {card: CardName.DELTA_PROJECT}});
      break;

    case Tag.SPACE: // +1 titanium production
      player.production.add(Resource.TITANIUM, 1, {log: true, from: {card: CardName.DELTA_PROJECT}});
      break;

    case Tag.SCIENCE: // Look at top 4 cards, take 2, discard rest
      player.game.defer(DrawCards.keepSome(player, 4, {keepMax: 2}));
      break;

    case Tag.PLANT: { // Gain 1 plant per plant tag
      const plantCount = player.tags.count(Tag.PLANT);
      player.stock.add(Resource.PLANTS, plantCount, {log: true, from: {card: CardName.DELTA_PROJECT}});
      break;
    }

    case Tag.MICROBE: { // Reuse a used blue card action
      const actionCards = DeltaProjectExpansion.getUsableUsedActionCards(player);
      if (actionCards.length > 0) {
        player.defer(() => new SelectCard<IActionCard & ICard>(
          'Use a blue card action that has already been used this generation',
          'Take action',
          actionCards,
        ).andThen(([card]) => {
          player.game.log('${0} reused ${1} action via ${2}', (b) => b.player(player).card(card).cardName(CardName.DELTA_PROJECT));
          return card.action(player);
        }));
      }
      break;
    }

    case Tag.JOVIAN: { // Gain one Jovian tag
      const progress = DeltaProjectExpansion.getProgress(player);
      if (!progress.jovianBonus) {
        progress.jovianBonus = true;
        player.tags.extraJovianTags++;
        player.triggerOnNonCardTagAdded(Tag.JOVIAN);
        for (const p of player.game.playersInGenerationOrder) {
          for (const card of p.tableau) {
            card.onNonCardTagAddedByAnyPlayer?.(p, Tag.JOVIAN);
          }
        }
        player.game.log('${0} gained a :tag:jovian: Jovian tag from the Delta Project', (b) => b.player(player));
      }
      break;
    }

    case Tag.ANIMAL: // Add 2 animals to any card
      player.game.defer(new AddResourcesToCard(player, CardResource.ANIMAL, {count: 2}));
      break;
    }
  }

  public static getUsableUsedActionCards(player: IPlayer): Array<IActionCard & ICard> {
    const result: Array<IActionCard & ICard> = [];
    for (const playedCard of player.tableau) {
      if (!isIActionCard(playedCard)) {
        continue;
      }
      if (isIHasCheckLoops(playedCard) && playedCard.getCheckLoops() >= 2) {
        continue;
      }
      if (player.actionsThisGeneration.has(playedCard.name) && playedCard.canAct(player)) {
        result.push(playedCard);
      }
    }
    return result;
  }

  public static calculateVictoryPoints(player: IPlayer, builder: VictoryPointsBreakdownBuilder): void {
    const progress = player.deltaProjectData;
    if (progress === undefined) {
      return;
    }

    if (progress.position === VP5_POSITION) {
      builder.setVictoryPoints('victoryPoints', 5, 'Delta Project (5VP)');
    } else if (progress.position === VP2_POSITION) {
      builder.setVictoryPoints('victoryPoints', 2, 'Delta Project (2VP)');
    }
  }
}
