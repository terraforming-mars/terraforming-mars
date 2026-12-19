import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class MartianRepublic extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.MARTIAN_REPUBLIC,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.MARS}},
        city: {},
        stock: {megacredits: 3},
      },

      metadata: {
        cardNumber: 'Y38',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.MARS).br;
          b.city().megacredits(3);
        }),
        description: 'Place 2 delegates into Mars First. Place a city tile and gain 3 M€.',
      },
    });
  }
}
