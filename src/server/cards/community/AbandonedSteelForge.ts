import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class AbandonedSteelForge extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.ABANDONED_STEEL_FORGE,

      behavior: {
        stock: {steel: 9},
        drawCard: {count: 2, tag: Tag.BUILDING},
      },

      metadata: {
        cardNumber: 'Y20',
        renderData: CardRenderer.builder((b) => {
          b.steel(9).br.br;
          b.cards(2, {secondaryTag: Tag.BUILDING});
        }),
        description: 'Gain 9 steel. Reveal cards until you reveal two cards with building tags. Take them into your hand and discard the rest.',
      },
    });
  }
}
