import {Tag} from '@/common/cards/Tag';
import {CardResource} from '@/common/CardResource';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class WildlifeSponsors extends PreludeCard implements IProjectCard {
  /** Cards that show an animal icon without an animal tag or holding animals. */
  public static readonly animalIconCards: ReadonlySet<CardName> = new Set([
    CardName.IMPORTED_HYDROGEN,
    CardName.EOS_CHASMA_NATIONAL_PARK,
    CardName.VIRAL_ENHANCERS,
    CardName.VIRUS,
    CardName.DECOMPOSERS,
    CardName.LARGE_CONVOY,
    CardName.IMPORTED_NITROGEN,
    CardName.PROTECTED_HABITATS,
    CardName.LOCAL_HEAT_TRAPPING,
    CardName.FREYJA_BIODOMES,
    CardName.GMO_CONTRACT,
    CardName.MOHOLE_LAKE,
    CardName.MEAT_INDUSTRY,
    CardName.BIO_PRINTING_FACILITY,
    CardName.ECOLOGICAL_SURVEY,
  ]);

  constructor() {
    super({
      name: CardName.WILDLIFE_SPONSORS,
      tags: [Tag.ANIMAL],

      behavior: {
        production: {megacredits: 3},
      },

      metadata: {
        cardNumber: 'Y30',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.megacredits(3)).nbsp;
          b.cards(2, {secondaryTag: Tag.ANIMAL}).br;
        }),
        description: 'Increase your M€ production 3 steps. Draw 2 cards with an animal icon or tag.',
      },
    });
  }

  public static hasAnimalIcon(card: IProjectCard): boolean {
    return card.tags.includes(Tag.ANIMAL) ||
      card.resourceType === CardResource.ANIMAL ||
      WildlifeSponsors.animalIconCards.has(card.name);
  }

  public override bespokePlay(player: IPlayer) {
    player.drawCard(2, {include: WildlifeSponsors.hasAnimalIcon});
    return undefined;
  }
}
