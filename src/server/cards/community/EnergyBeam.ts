import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class EnergyBeam extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.ENERGY_BEAM,
      tags: [Tag.POWER],

      behavior: {
        production: {megacredits: -1, energy: 2, heat: 2},
      },

      metadata: {
        cardNumber: 'Y34',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(-1).energy(2).heat(2));
        }),
        description: 'Decrease your M€ production 1 step. Increase your energy and heat production 2 steps each.',
      },
    });
  }
}
