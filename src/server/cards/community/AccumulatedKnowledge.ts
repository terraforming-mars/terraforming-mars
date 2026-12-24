import {Tag} from '@/common/cards/Tag';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {SelectOption} from '@/server/inputs/SelectOption';
import {digit} from '../Options';

export class AccumulatedKnowledge extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.ACCUMULATED_KNOWLEDGE,
      tags: [Tag.SCIENCE],

      behavior: {
        drawCard: 4,
      },

      metadata: {
        cardNumber: 'Y08',
        renderData: CardRenderer.builder((b) => {
          b.cards(4, {digit}).br;
          b.cards(-1).nbsp.plus().cards(1);
        }),
        description: 'Draw 4 cards. You may discard a card to draw a card.',
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      if (player.cardsInHand.length === 0) {
        return undefined;
      }
      return new OrOptions(
        new SelectCard('Select a card to discard', 'Discard', player.cardsInHand)
          .andThen(([card]) => {
            player.discardCardFromHand(card, {log: true});
            player.drawCard();
            return undefined;
          }),
        new SelectOption('Do nothing'),
      );
    });
    return undefined;
  }
}
