import {PartyName} from '@/common/turmoil/PartyName';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class IntellectualistMovement extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.INTELLECTUALIST_MOVEMENT,

      behavior: {
        turmoil: {sendDelegates: {count: 2, party: PartyName.SCIENTISTS}},
        drawCard: 3,
      },

      metadata: {
        cardNumber: 'Y42',
        renderData: CardRenderer.builder((b) => {
          b.delegates(2).plate(PartyName.SCIENTISTS).br;
          b.cards(3);
        }),
        description: 'Place 2 delegates into Scientists and draw 3 cards.',
      },
    });
  }
}
