import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class Microalgae extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.MICROALGAE,
      tags: [Tag.MICROBE],

      behavior: {
        ocean: {},
        production: {plants: 1},
        stock: {plants: 2},
      },

      metadata: {
        cardNumber: 'Y27',
        renderData: CardRenderer.builder((b) => {
          b.oceans(1);
          b.production((pb) => pb.plants(1));
          b.plants(2);
        }),
        description: 'Place an ocean tile. Increase your plant production 1 step. Gain 2 plants.',
      },
    });
  }
}
