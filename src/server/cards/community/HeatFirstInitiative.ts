import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class HeatFirstInitiative extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.HEAT_FIRST_INITIATIVE,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.KELVINISTS}},
        global: {temperature: 2},
      },

      metadata: {
        cardNumber: 'Y37',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.KELVINISTS).br;
          b.temperature(2);
        }),
        description: 'Place 2 delegates into Kelvinists and raise the temperature 2 steps.',
      },
    });
  }
}
