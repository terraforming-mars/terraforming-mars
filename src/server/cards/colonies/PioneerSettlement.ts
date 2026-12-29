import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {CardType} from '../../../common/cards/CardType';
import {CanAffordOptions, IPlayer} from '../../IPlayer';
import {CardName} from '../../../common/cards/CardName';
import {Resource} from '../../../common/Resource';
import {ColonyName} from '../../../common/colonies/ColonyName';
import {BuildColony} from '../../deferredActions/BuildColony';
import {CardRenderer} from '../render/CardRenderer';
import {Card} from '../Card';
import {max} from '../Options';

export class PioneerSettlement extends Card implements IProjectCard {
  constructor() {
    super({
      cost: 13,
      tags: [Tag.SPACE],
      name: CardName.PIONEER_SETTLEMENT,
      type: CardType.AUTOMATED,
      requirements: {colonies: 1, max},
      victoryPoints: 2,

      metadata: {
        cardNumber: 'C29',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(-2));
          b.nbsp.colonies(1);
        }),
        description: 'Requires that you have no more than 1 colony. Decrease your M€ production 2 steps. Place a colony.',
      },
    });
  }

  // TODO(kberg): this behavior is duplicated in Minority Refuge
  /** True when only Luna raises the M€ production enough to pay for the card. */
  private needsLuna(player: IPlayer): boolean {
    const production = player.production.megacredits;
    return production < -4 || (production === -4 && !player.tableau.has(CardName.POSEIDON));
  }

  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions): boolean {
    if (player.colonies.getPlayableColonies(/* allowDuplicate= */ false, canAffordOptions).length === 0) {
      return false;
    }

    let lunaIsAvailable = false;
    let coloniesCount = 0;
    const hasOneColonyMax = player.game.colonies.every((colony) => {
      if (colony.name === ColonyName.LUNA &&
          colony.isFull() === false &&
          colony.colonies.includes(player.id) === false) {
        lunaIsAvailable = true;
      }
      coloniesCount += colony.colonies.filter((owner) => owner === player.id).length;
      if (coloniesCount > 1) {
        return false;
      }
      return true;
    });

    if (hasOneColonyMax === false) {
      return false;
    }

    if (this.needsLuna(player)) {
      if (lunaIsAvailable === false) {
        return false;
      }
      this.addWarning('buildOnLuna');
    }

    return true;
  }

  public override bespokePlay(player: IPlayer) {
    const openColonies = this.needsLuna(player) ?
      player.game.colonies.filter((colony) => colony.name === ColonyName.LUNA) :
      undefined;
    player.game.defer(new BuildColony(player, {title: 'Select colony for Pioneer Settlement', colonies: openColonies}))
      .andThen(() => player.production.add(Resource.MEGACREDITS, -2));
    return undefined;
  }
}
