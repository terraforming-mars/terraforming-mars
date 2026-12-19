import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class EcologyLake extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.ECOLOGY_LAKE,
      tags: [Tag.PLANT],

      behavior: {
        ocean: {},
        stock: {plants: 5},
      },

      metadata: {
        cardNumber: 'Y32',
        renderData: CardRenderer.builder((b) => {
          b.oceans(1).br;
          b.plants(5);
        }),
        description: 'Place an ocean tile. Gain 5 plants.',
      },
    });
  }
}
