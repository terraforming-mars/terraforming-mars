import {IProjectCard} from '../IProjectCard';
import {Tag} from '../../../common/cards/Tag';
import {Card} from '../Card';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {digit} from '../Options';
import {CanAffordOptions, IPlayer} from '../../IPlayer';
import {CardResource} from '../../../common/CardResource';
import {SelectCard} from '../../inputs/SelectCard';
import {Resource} from '../../../common/Resource';
import {DEFAULT_PAYMENT_VALUES} from '../../../common/inputs/Payment';

export class SoilEnrichment extends Card implements IProjectCard {
  constructor() {
    super({
      type: CardType.EVENT,
      name: CardName.SOIL_ENRICHMENT,
      tags: [Tag.MICROBE, Tag.PLANT],
      cost: 6,

      metadata: {
        description: 'Spend 1 microbe from ANY of your cards to gain 5 plants',
        cardNumber: 'X67',
        renderData: CardRenderer.builder((b) => {
          b.minus().resource(CardResource.MICROBE).asterix().nbsp.plus().plants(5, {digit});
        }),
      },
    });
  }

  private eligibleCards(player: IPlayer) {
    return player.getCardsWithResources(CardResource.MICROBE);
  }

  public override bespokeCanPlay(player: IPlayer, canAffordOptions: CanAffordOptions) {
    const cards = this.eligibleCards(player);
    if (canAffordOptions.microbes === true && cards.length === 1 && cards[0].name === CardName.PSYCHROPHILES) {
      // One microbe is spent by this card's effect, so it can't pay for the card too.
      return player.canAfford({...canAffordOptions, cost: canAffordOptions.cost + DEFAULT_PAYMENT_VALUES.microbes});
    }
    return cards.length > 0;
  }

  public override play(player: IPlayer) {
    const cards = this.eligibleCards(player);
    const input = new SelectCard('Select card to remove 1 microbe from', 'Select', cards)
      .andThen(([card]) => {
        player.removeResourceFrom(card);
        player.stock.add(Resource.PLANTS, 5);
        player.game.log('${0} removed 1:cr:microbe: from ${1} to gain 5:r:plants:', (b) => b.player(player).card(card));
        return undefined;
      });

    if (cards.length === 1) {
      return input.cb(cards);
    }

    return input;
  }
}
