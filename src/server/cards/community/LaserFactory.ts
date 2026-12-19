import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class LaserFactory extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.LASER_FACTORY,
      tags: [Tag.SPACE],

      behavior: {
        production: {titanium: 1, heat: 2},
      },

      metadata: {
        cardNumber: 'Y22',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.titanium(1).heat(2));
        }),
        description: 'Increase your titanium production 1 step and your heat production 2 steps.',
      },
    });
  }
}
