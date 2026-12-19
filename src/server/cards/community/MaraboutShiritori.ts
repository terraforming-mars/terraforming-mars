import {Tag} from '@/common/cards/Tag';
import {CardType} from '@/common/cards/CardType';
import {CardName} from '@/common/cards/CardName';
import {IPlayer} from '@/server/IPlayer';
import {ICard} from '@/server/cards/ICard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CorporationCard} from '@/server/cards/corporation/CorporationCard';
import {ICorporationCard} from '@/server/cards/corporation/ICorporationCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {Size} from '@/common/cards/render/Size';

const PROJECT_CARD_TYPES: ReadonlyArray<CardType> = [CardType.AUTOMATED, CardType.ACTIVE, CardType.EVENT];

export class MaraboutShiritori extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.MARABOUT_SHIRITORI,
      startingMegaCredits: 35,

      metadata: {
        cardNumber: 'R56',
        description: 'You start with 35 M€.',
        renderData: CardRenderer.builder((b) => {
          b.br.br.br;
          b.megacredits(35);
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.effect('The next card you play costs 3 M€ less if it shares a tag with the last project card you played this generation.', (eb) => {
              eb.tag(Tag.WILD).text('=', {size: Size.SMALL}).text('LAST', {size: Size.SMALL}).tag(Tag.WILD).startEffect.megacredits(-3).asterix();
            });
          });
        }),
      },
    });
  }

  /** Tags of the last project card the owner played this generation. */
  public data: {lastTags: Array<Tag>} = {lastTags: []};

  // TODO(kberg): Ensure this works for Clone tags. Perhaps instead of saving
  // the tags, just read lastCardPlayed.
  public override getCardDiscount(_player: IPlayer, card: IProjectCard): number {
    const lastTags = this.data.lastTags;
    if (lastTags.includes(Tag.WILD) || card.tags.some((tag) => lastTags.includes(tag))) {
      return 3;
    }
    return 0;
  }

  public onCardPlayed(_player: IPlayer, card: ICard) {
    if (PROJECT_CARD_TYPES.includes(card.type)) {
      this.data.lastTags = [...card.tags];
    }
  }

  public onProductionPhase() {
    this.data.lastTags = [];
    return undefined;
  }
}
