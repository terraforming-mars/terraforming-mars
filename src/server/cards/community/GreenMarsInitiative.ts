import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class GreenMarsInitiative extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.GREEN_MARS_INITIATIVE,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.GREENS}},
        greenery: {},
      },

      metadata: {
        cardNumber: 'Y41',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.GREENS).br;
          b.greenery();
        }),
        description: 'Place 2 delegates into Greens and place a greenery tile.',
      },
    });
  }
}
