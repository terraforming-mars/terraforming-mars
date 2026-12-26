import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {Card} from '@/server/cards/Card';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {digit} from '@/server/cards/Options';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {IPlayer} from '@/server/IPlayer';

export class DevelopmentManager extends Card implements IProjectCard {
  constructor() {
    super({
      name: CardName.DEVELOPMENT_MANAGER,
      type: CardType.ACTIVE,
      cost: 8,
      tags: [Tag.EARTH],
      metadata: {
        cardNumber: 'DP06',
        renderData: CardRenderer.builder((b) => {
          b.effect('Gain 2 M€ each time you increase one type of production by at least two steps or advance at least two steps on the Delta Project track.', (eb) => {
            eb.production((pb) => pb.wild(2, {digit})).nbsp.or().nbsp.text('2+').deltaProject().startEffect.megacredits(2);
          });
        }),
      },
    });
  }

  public onDeltaProjectAdvance(cardOwner: IPlayer, mover: IPlayer, steps: number): void {
    if (cardOwner === mover) {
      this.rewardIncrease(cardOwner, steps);
    }
  }

  public onProductionGain(player: IPlayer, _resource: Resource, amount: number): void {
    this.rewardIncrease(player, amount);
  }

  private rewardIncrease(player: IPlayer, steps: number): void {
    if (steps >= 2) {
      player.stock.add(Resource.MEGACREDITS, 2, {log: true, from: {card: this}});
    }
  }
}
