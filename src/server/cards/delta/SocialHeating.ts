import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {Card} from '@/server/cards/Card';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {IPlayer} from '@/server/IPlayer';

export class SocialHeating extends Card implements IProjectCard {
  constructor() {
    super({
      name: CardName.SOCIAL_HEATING,
      type: CardType.ACTIVE,
      cost: 12,
      tags: [Tag.BUILDING],
      requirements: {cities: 1},
      metadata: {
        cardNumber: 'DP05',
        description: 'Requires you to have a city in play.',
        renderData: CardRenderer.builder((b) => {
          b.effect('Whenever any player moves on the Delta Project track, gain 1 heat per step they moved.', (eb) => {
            eb.text('X').deltaProject().startEffect.text('X').heat(1);
          });
        }),
      },
    });
  }

  public onDeltaProjectAdvance(cardOwner: IPlayer, _mover: IPlayer, steps: number): void {
    cardOwner.stock.add(Resource.HEAT, steps, {log: true, from: {card: this}});
  }
}
