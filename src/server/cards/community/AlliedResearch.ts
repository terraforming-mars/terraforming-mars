import {Tag} from '@/common/cards/Tag';
import {Resource} from '@/common/Resource';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {Size} from '@/common/cards/render/Size';
import {digit} from '../Options';

export class AlliedResearch extends PreludeCard implements IProjectCard, IActionCard {
  constructor() {
    super({
      name: CardName.ALLIED_RESEARCH,
      tags: [Tag.EARTH, Tag.SCIENCE],

      metadata: {
        cardNumber: 'Y44',
        renderData: CardRenderer.builder((b) => {
          b.action('Discard your hand for 1 M€ per card, then draw 4 cards.', (ab) => {
            ab.minus().text('ALL', {size: Size.SMALL}).cards(1).startAction.megacredits(1).asterix().nbsp.cards(4, {digit});
          });
        }),
      },
    });
  }

  public canAct(): boolean {
    return true;
  }

  public action(player: IPlayer) {
    const hand = [...player.cardsInHand];
    for (const card of hand) {
      player.discardCardFromHand(card);
    }
    player.stock.add(Resource.MEGACREDITS, hand.length, {log: true});
    player.drawCard(4);
    return undefined;
  }
}
