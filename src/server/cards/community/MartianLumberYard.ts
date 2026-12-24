import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class MartianLumberYard extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.MARTIAN_LUMBER_YARD,
      tags: [Tag.BUILDING],

      behavior: {
        production: {steel: 1, plants: 1},
        stock: {steel: 2, plants: 3},
      },

      metadata: {
        cardNumber: 'Y14',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.steel(1).plants(1)).br;
          b.steel(2).plants(3);
        }),
        description: 'Increase your steel and plant production 1 step. Gain 2 steel and 3 plants.',
      },
    });
  }
}
