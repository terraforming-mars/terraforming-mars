import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class GeothermalVent extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.GEOTHERMAL_VENT,

      behavior: {
        global: {temperature: 2},
        production: {heat: 2},
      },

      metadata: {
        cardNumber: 'Y12',
        renderData: CardRenderer.builder((b) => {
          b.temperature(2).br;
          b.production((pb) => pb.heat(2));
        }),
        description: 'Raise temperature 2 steps. Increase your heat production 2 steps.',
      },
    });
  }
}
