import {Tag} from '@/common/cards/Tag';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class NitrateReducers extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.NITRATE_REDUCERS,
      tags: [Tag.VENUS, Tag.MICROBE],

      behavior: {
        production: {megacredits: 3},
        drawCard: {count: 2, tag: Tag.MICROBE},
      },

      metadata: {
        cardNumber: 'Y15',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(3)).nbsp;
          b.cards(2, {secondaryTag: Tag.MICROBE}).br;
        }),
        description: 'Increase your M€ production 3 steps. Draw 2 microbe cards.',
      },
    });
  }
}
