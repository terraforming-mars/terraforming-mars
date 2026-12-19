import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class PreservationistCampaign extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.PRESERVATIONIST_CAMPAIGN,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.REDS}},
        tr: -1,
        stock: {megacredits: 18},
      },

      metadata: {
        cardNumber: 'Y39',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.REDS).br;
          b.minus().tr(1).megacredits(18);
        }),
        description: 'Place 2 delegates into Reds. Lower your TR 1 step and gain 18 M€.',
      },
    });
  }
}
