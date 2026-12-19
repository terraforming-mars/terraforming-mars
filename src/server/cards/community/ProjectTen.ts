import {CardName} from '@/common/cards/CardName';
import {Resource} from '@/common/Resource';
import {IPlayer} from '@/server/IPlayer';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {digit} from '@/server/cards/Options';

export class ProjectTen extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.PROJECT_TEN,
      startingMegaCredits: 45,

      metadata: {
        cardNumber: 'R51',
        description: 'You start with 45 M€. Keep all 10 project cards for free.',
        renderData: CardRenderer.builder((b) => {
          b.br.br;
          b.megacredits(45).nbsp.cards(10, {digit});
        }),
      },
    });
  }

  public override bespokePlay(player: IPlayer) {
    // Only the starting hand is free. The hand was already paid for before this corporation plays.
    if (player.playedCards.corporations().length === 1) {
      const refund = player.cardsInHand.length * player.cardCost;
      player.stock.add(Resource.MEGACREDITS, refund, {log: true, from: {card: this}});
    }
    return undefined;
  }
}
