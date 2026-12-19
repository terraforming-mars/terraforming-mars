import {Tag} from '@/common/cards/Tag';
import {CardName} from '@/common/cards/CardName';
import {CardResource} from '@/common/CardResource';
import {Size} from '@/common/cards/render/Size';
import {IPlayer} from '@/server/IPlayer';
import {IActionCard} from '@/server/cards/ICard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';
import {DiscardCards} from '@/server/deferredActions/DiscardCards';
import {DrawCards} from '@/server/deferredActions/DrawCards';
import {Priority} from '@/server/deferredActions/Priority';
import {all, digit} from '@/server/cards/Options';

export class SecretSantaSociety extends CorporationCard implements ICorporationCard, IActionCard {
  constructor() {
    super({
      name: CardName.SECRET_SANTA_SOCIETY,
      tags: [Tag.WILD],
      resourceType: CardResource.SCIENCE,
      startingMegaCredits: 36,

      metadata: {
        cardNumber: 'R57',
        description: 'You start with 36 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br.br;
          b.megacredits(36);
          b.corpBox('action', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.action(undefined, (eb) => {
              eb.empty().startAction.resource(CardResource.SCIENCE).nbsp.or(Size.LARGE);
            });
            ce.vSpace(Size.SMALL);
            ce.action('Add 1 science resource to this card, OR remove 1 science resource from this card to discard 1 card, then draw 3 cards. All OPPONENTS draw 1 card.', (eb) => {
              eb.resource(CardResource.SCIENCE).startAction.minus().cards(1).cards(3, {digit}).nbsp.cards(1, {all}).asterix();
            });
          });
        }),
      },
    });
  }

  public canAct(): boolean {
    return true;
  }

  private canSpendResource(player: IPlayer): boolean {
    return this.resourceCount > 0 && player.cardsInHand.length > 0;
  }

  public action(player: IPlayer) {
    if (!this.canSpendResource(player)) {
      player.addResourceTo(this, {qty: 1, log: true});
      return undefined;
    }
    const addResource = new SelectOption('Add 1 science resource to this card', 'Add resource').andThen(() => {
      player.addResourceTo(this, {qty: 1, log: true});
      return undefined;
    });
    const spendResource = new SelectOption('Remove 1 science resource to discard 1 card and draw 3 cards', 'Remove resource').andThen(() => {
      player.removeResourceFrom(this, 1);
      player.game.defer(new DiscardCards(player), Priority.SPONSORED_ACADEMIES);
      player.game.defer(DrawCards.keepAll(player, 3), Priority.SPONSORED_ACADEMIES);
      for (const opponent of player.opponents) {
        player.game.defer(DrawCards.keepAll(opponent));
      }
      return undefined;
    });
    return new OrOptions(addResource, spendResource);
  }
}
