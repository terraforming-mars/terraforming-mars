import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class Stakeholders extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.STAKEHOLDERS,

      behavior: {
        stock: {megacredits: 14},
        drawCard: {count: 2, type: CardType.EVENT},
      },

      metadata: {
        cardNumber: 'Y33',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(14).br.br;
          b.cards(2, {secondaryTag: Tag.EVENT});
        }),
        description: 'Gain 14 M€. Reveal cards until you reveal two event cards. Take them into your hand and discard the rest.',
      },
    });
  }
}
