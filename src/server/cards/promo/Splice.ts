import {Tag} from '../../../common/cards/Tag';
import {IPlayer} from '../../IPlayer';
import {ICorporationCard} from '../corporation/ICorporationCard';
import {CorporationCard} from '../corporation/CorporationCard';
import {SelectOption} from '../../inputs/SelectOption';
import {OrOptions} from '../../inputs/OrOptions';
import {CardResource} from '../../../common/CardResource';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {Size} from '../../../common/cards/render/Size';
import {Resource} from '../../../common/Resource';
import {all} from '../Options';
import {message} from '../../logs/MessageBuilder';
import {ICard} from '../ICard';
import {GainResourcesDeferred} from '../../deferredActions/GainResourcesDeferred';

export class Splice extends CorporationCard implements ICorporationCard {
  constructor() {
    super({
      name: CardName.SPLICE,
      tags: [Tag.MICROBE],
      startingMegaCredits: 44,

      firstAction: {
        text: 'Draw a card with a microbe tag',
        drawCard: {count: 1, tag: Tag.MICROBE},
      },

      metadata: {
        cardNumber: 'R28',
        description: 'You start with 44 M€. As your first action, reveal cards until you have revealed a microbe tag. Take it and discard the rest.',
        renderData: CardRenderer.builder((b) => {
          b.megacredits(44).nbsp.cards(1, {secondaryTag: Tag.MICROBE});
          b.corpBox('effect', (ce) => {
            ce.vSpace(Size.LARGE);
            ce.effect(undefined, (eb) => {
              eb.tag(Tag.MICROBE, {all}).startEffect;
              eb.megacredits(2, {all}).or().resource(CardResource.MICROBE, {all}).asterix();
            });
            ce.vSpace();
            ce.effect('When a microbe tag is played, incl. this, THAT PLAYER gains 2 M€, or adds a microbe to THAT card, and you gain 2 M€.', (eb) => {
              eb.tag(Tag.MICROBE, {all}).startEffect;
              eb.megacredits(2);
            });
          });
        }),
      },
    });
  }

  public onCardPlayedByAnyPlayer(player: IPlayer, card: ICard, cardPlayer: IPlayer) {
    const game = player.game;
    const microbeTags = cardPlayer.tags.cardTagCount(card, Tag.MICROBE);
    if (microbeTags === 0) {
      return;
    }

    const gain = microbeTags * 2;

    // Splice owner gets 2M€ per microbe tag
    game.defer(new GainResourcesDeferred(player, Resource.MEGACREDITS, {count: gain, log: true, from: {card: this}}));

    // MarsBot's M€ are its own supply, which gaining on its player leaves alone.
    if (cardPlayer.isMarsBot) {
      game.marsBot?.gainMc(gain);
      game.log('${0} gained ${1} ${2} because of ${3}',
        (b) => b.player(cardPlayer).number(gain).resource(Resource.MEGACREDITS).card(this));
      return;
    }

    const gainResource = new SelectOption('Add a microbe resource to this card', 'Add microbe').andThen(() => {
      cardPlayer.addResourceTo(card, {log: true});
      return undefined;
    });

    const gainMC = new SelectOption(
      message('Gain ${0} M€', (b) => b.number(gain)),
      'Gain M€')
      .andThen(() => {
        game.defer(new GainResourcesDeferred(cardPlayer, Resource.MEGACREDITS, {count: gain, log: true, from: {card: this}}));
        return undefined;
      });

    if (card.resourceType === CardResource.MICROBE) {
      // Card player chooses between 2 M€ and a microbe on card, if possible
      cardPlayer.defer(new OrOptions(gainResource, gainMC));
    } else {
      gainMC.cb(undefined);
    }
  }
}
