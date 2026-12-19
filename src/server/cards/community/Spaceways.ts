import {Tag} from '@/common/cards/Tag';
import {CardType} from '@/common/cards/CardType';
import {Resource} from '@/common/Resource';
import {CardName} from '@/common/cards/CardName';
import {IPlayer} from '@/server/IPlayer';
import {ICard} from '@/server/cards/ICard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {Size} from '@/common/cards/render/Size';
import {all} from '@/server/cards/Options';

export class Spaceways extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.SPACEWAYS,
      tags: [Tag.SPACE],
      startingMegaCredits: 42,

      behavior: {
        stock: {titanium: 2},
      },

      metadata: {
        cardNumber: 'R55',
        description: 'You start with 42 M€ and 2 titanium.',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(42).titanium(2);
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.effect(undefined, (eb) => {
              eb.tag(Tag.SPACE, {all}).tag(Tag.EVENT, {all}).startEffect.megacredits(2);
            });
            ce.vSpace();
            ce.effect('When any player plays a space event, gain 2 M€. When you play a space event, increase your M€ production 1 step.', (eb) => {
              eb.tag(Tag.SPACE).tag(Tag.EVENT).startEffect.production((pb) => pb.megacredits(1));
            });
          });
        }),
      },
    });
  }

  public onCardPlayedByAnyPlayer(thisCardOwner: IPlayer, card: ICard, activePlayer: IPlayer) {
    if (card.type !== CardType.EVENT || !card.tags.includes(Tag.SPACE)) {
      return;
    }
    thisCardOwner.stock.add(Resource.MEGACREDITS, 2, {log: true, from: {card: this}});
    if (activePlayer === thisCardOwner) {
      thisCardOwner.production.add(Resource.MEGACREDITS, 1, {log: true, from: {card: this}});
    }
  }
}
