import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class SolarBatteries extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.SOLAR_BATTERIES,
      tags: [Tag.POWER],

      behavior: {
        global: {temperature: 1},
        production: {energy: 1},
        stock: {megacredits: 7},
      },

      metadata: {
        cardNumber: 'Y21',
        renderData: CardRenderer.builder((b) => {
          b.temperature(1);
          b.production((pb) => pb.energy(1));
          b.megacredits(7);
        }),
        description: 'Raise temperature 1 step. Increase your energy production 1 step. Gain 7 M€.',
      },
    });
  }
}
