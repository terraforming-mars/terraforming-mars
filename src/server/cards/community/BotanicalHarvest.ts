import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class BotanicalHarvest extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.BOTANICAL_HARVEST,
      tags: [Tag.PLANT],

      behavior: {
        global: {oxygen: 1},
        production: {plants: 1},
        stock: {plants: 5},
      },

      metadata: {
        cardNumber: 'Y09',
        renderData: CardRenderer.builder((b) => {
          b.oxygen(1).production((pb) => pb.plants(1)).br;
          b.plants(5);
        }),
        description: 'Raise oxygen 1 step. Increase your plant production 1 step. Gain 5 plants.',
      },
    });
  }
}
