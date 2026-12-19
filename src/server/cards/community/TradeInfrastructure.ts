import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class TradeInfrastructure extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.TRADE_INFRASTRUCTURE,
      tags: [Tag.POWER],

      behavior: {
        production: {energy: 1},
        stock: {energy: 3},
        colonies: {addTradeFleet: 1},
      },

      metadata: {
        cardNumber: 'Y17',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.energy(1)).br;
          b.energy(3).tradeFleet();
        }),
        description: 'Increase your energy production 1 step. Gain 3 energy. Gain 1 trade fleet.',
      },
    });
  }
}
