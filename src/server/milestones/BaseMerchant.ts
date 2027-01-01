import {IMilestone} from '@/server/milestones/IMilestone';
import {IPlayer} from '@/server/IPlayer';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MilestoneName} from '@/common/ma/MilestoneName';
import {Units} from '@/common/Units';
import {ALL_RESOURCES} from '@/common/Resource';
import {Tag} from '@/common/cards/Tag';

/**
 * A milestone for holding `quantity` of each standard resource after paying the claim cost.
 */
export abstract class BaseMerchant implements IMilestone {
  public readonly name: MilestoneName;
  public readonly description: string;
  public readonly automaDescription: string;
  private readonly quantity: number;
  /** Resources that must remain after paying the claim cost. */
  public readonly reserveUnits: Units;

  constructor(name: MilestoneName, quantity: number) {
    this.name = name;
    this.description = `${quantity} of each standard resource (after paying the claim cost)`;
    this.automaDescription = `All tracks ≥ ${quantity} (except Venus)`;
    this.quantity = quantity;
    this.reserveUnits = Units.every(quantity);
  }

  /**
   * Counts the standard resources with at least `quantity`.
   */
  public getScore(player: IPlayer): number {
    return ALL_RESOURCES.filter((resource) => player.stock.get(resource) >= this.quantity).length;
  }

  public canClaim(player: IPlayer): boolean {
    return player.canAfford({cost: player.milestoneCost(), reserveUnits: this.reserveUnits});
  }

  /** MarsBot needs space `quantity` on every track except Venus (rulebook C p.13). */
  public marsBotCanClaim(marsBot: IMarsBot): boolean {
    return this.marsBotScore(marsBot) >= this.quantity;
  }

  public marsBotScore(marsBot: IMarsBot): number {
    return Math.min(...marsBot.marsBotBoard.tracks
      .filter((track) => !track.definition.tags.includes(Tag.VENUS))
      .map((track) => track.position));
  }
}
