import {ColonyName} from '@/common/colonies/ColonyName';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import type {IMarsBot} from '@/server/automa/IMarsBot';

/**
 * The tag of the MarsBot track that each colony tile's storage area advances when it fills (rulebook C, p.4).
 *
 * The tags are the ones printed on each storage area of the Shipping Board. The track a tag
 * advances depends on the board (on Vastitas Borealis, microbes advance the Science track).
 * Titan has no entry, its floaters never advance a track, and neither has Europa, which has
 * no storage area (rulebook C, p.4-5).
 */
export const COLONY_STORAGE_TAG: Partial<Record<ColonyName, Tag>> = {
  [ColonyName.CERES]: Tag.BUILDING,   // Steel
  [ColonyName.LUNA]: Tag.EVENT,       // Megacredits
  [ColonyName.IO]: Tag.EARTH,         // Heat
  [ColonyName.ENCELADUS]: Tag.MICROBE,
  [ColonyName.GANYMEDE]: Tag.PLANT,
  [ColonyName.CALLISTO]: Tag.POWER,   // Energy
  [ColonyName.MIRANDA]: Tag.ANIMAL,
  [ColonyName.TRITON]: Tag.SPACE,     // Titanium
  [ColonyName.PLUTO]: Tag.SCIENCE,    // Cards (rulebook C, p.5)
};

/**
 * The storage area that holds each standard resource for the player's steal and remove effects (rulebook C, p.5).
 *
 * Mirrors the resource printed on each area: Ceres steel, Triton titanium, Io heat, Callisto energy,
 * Ganymede plants, Luna M€.
 */
export const COLONY_STORAGE_FOR_RESOURCE: Record<Resource, ColonyName> = {
  [Resource.MEGACREDITS]: ColonyName.LUNA,
  [Resource.STEEL]: ColonyName.CERES,
  [Resource.TITANIUM]: ColonyName.TRITON,
  [Resource.PLANTS]: ColonyName.GANYMEDE,
  [Resource.ENERGY]: ColonyName.CALLISTO,
  [Resource.HEAT]: ColonyName.IO,
};

/**
 * MarsBot's Shipping Board, with a storage area for each colony tile (rulebook C, p.5).
 *
 * A storage area that reaches 5 resources gives back 5 and advances its track (rulebook C, p.4).
 */
export class MarsBotShippingBoard {
  public storage: Map<ColonyName, number> = new Map();

  constructor(private readonly marsBot: IMarsBot) {}

  /**
   * Adds `amount` resources to a colony tile's storage area, then advances its track once for every
   * 5 there.
   *
   * Europa's resources are dropped. Titan keeps any number, and advances no track (rulebook C, p.4-5).
   */
  public add(colonyName: ColonyName, amount: number): void {
    if (colonyName === ColonyName.EUROPA) {
      return;
    }

    const current = this.storage.get(colonyName) ?? 0;
    this.storage.set(colonyName, current + amount);

    if (colonyName === ColonyName.TITAN) {
      return;
    }

    this.checkOverflow(colonyName);
  }

  /** Trades each 5 resources in a storage area for a track advance, until the game is decided. */
  private checkOverflow(colonyName: ColonyName): void {
    const tag = COLONY_STORAGE_TAG[colonyName];
    if (tag === undefined || this.marsBot.game.isDoneWithFinalProduction()) {
      return;
    }

    while ((this.storage.get(colonyName) ?? 0) >= 5) {
      const current = this.storage.get(colonyName) ?? 0;
      this.storage.set(colonyName, current - 5);
      // Not "resolving a tag" for MarsBot's corp (BGG thread 3535330), but a microbe advance
      // still resolves the player's Pharmacy Union or Splice (rulebook B, p.4 FAQ)
      this.marsBot.advanceTrackOfTag(tag);
    }
  }

  /** Removes resources from a storage area, stopping at zero. */
  public spend(colonyName: ColonyName, amount: number): void {
    this.storage.set(colonyName, Math.max(0, this.get(colonyName) - amount));
  }

  /** The resources in a colony tile's storage area. */
  public get(colonyName: ColonyName): number {
    return this.storage.get(colonyName) ?? 0;
  }

  public serialize(): Partial<Record<ColonyName, number>> {
    return Object.fromEntries(this.storage);
  }

  public static deserialize(d: Partial<Record<ColonyName, number>>, marsBot: IMarsBot): MarsBotShippingBoard {
    const board = new MarsBotShippingBoard(marsBot);
    board.storage = new Map(Object.entries(d) as Array<[ColonyName, number]>);
    return board;
  }
}
