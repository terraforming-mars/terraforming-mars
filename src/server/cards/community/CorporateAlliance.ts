import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class CorporateAlliance extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.CORPORATE_ALLIANCE,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.UNITY}},
        production: {megacredits: 1, titanium: 1},
      },

      metadata: {
        cardNumber: 'Y40',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.UNITY).br;
          b.production((pb) => pb.megacredits(1).titanium(1));
        }),
        description: 'Place 2 delegates into Unity and increase your M€ and titanium production 1 step.',
      },
    });
  }
}
