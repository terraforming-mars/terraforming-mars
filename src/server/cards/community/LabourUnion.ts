import {Tag} from '@/common/cards/Tag';
import {CardName} from '@/common/cards/CardName';
import {IPlayer} from '@/server/IPlayer';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {IStandardProjectCard} from '@/server/cards/IStandardProjectCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {DiscardCards} from '@/server/deferredActions/DiscardCards';
import {Size} from '@/common/cards/render/Size';

/** The number of cards a player with Labour Union may keep in hand at the end of a generation. */
const MAX_HAND_SIZE = 6;

export class LabourUnion extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.LABOUR_UNION,
      tags: [Tag.BUILDING],
      startingMegaCredits: 55,

      metadata: {
        cardNumber: 'R51',
        description: 'You start with 55 M€.',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(55);
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.effect(undefined, (eb) => {
              eb.plate('Standard projects').startEffect.megacredits(-4);
            });
            ce.vSpace();
            ce.effect('Standard Projects cost 4 M€ less. At generation end, discard down to 6 cards.', (eb) => {
              eb.cards(1).startEffect.text('MAX 6 AT GEN END', {size: Size.SMALL});
            });
          });
        }),
      },
    });
  }

  public getStandardProjectDiscount(_player: IPlayer, _card: IStandardProjectCard): number {
    return 4;
  }

  public onProductionPhase(player: IPlayer) {
    const excess = player.cardsInHand.length - MAX_HAND_SIZE;
    if (excess > 0) {
      player.game.defer(new DiscardCards(player, excess, excess));
    }
    return undefined;
  }
}
