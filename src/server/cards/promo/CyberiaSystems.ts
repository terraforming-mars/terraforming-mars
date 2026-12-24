import {Tag} from '../../../common/cards/Tag';
import {CardType} from '../../../common/cards/CardType';
import {CardName} from '../../../common/cards/CardName';
import {CardRenderer} from '../render/CardRenderer';
import {RoboticWorkforceBase} from '../base/RoboticWorkforceBase';
import {Size} from '../../../common/cards/render/Size';
import {IPlayer} from '../../IPlayer';
import {ICard} from '../ICard';
import {Priority} from '../../deferredActions/Priority';
import {uppercase} from '../Options';

const HELP_TEXT = `
Officially this requires 2 cards with production bonuses. That can't be predicted on this server yet, so the language here is changed to "up to 2 cards."

The two copies resolve one after the other, so the first copy can make the second one possible. For instance, copying a card that raises energy production lets the second copy spend that energy production.

However, this server only checks that you can copy at least one card right now. It does not check whether some order lets you copy two, so you may only get to copy one. The first choice also only lists cards you can copy right now, so pick the card that makes the other possible first.
` as const;

export class CyberiaSystems extends RoboticWorkforceBase {
  constructor() {
    super({
      type: CardType.AUTOMATED,
      name: CardName.CYBERIA_SYSTEMS,
      cost: 16,

      behavior: {production: {steel: 1}},

      metadata: {
        cardNumber: 'X53',
        renderData: CardRenderer.builder((b) => {
          b.production((pb) => pb.steel(1));
          b.text('Copy', {size: Size.SMALL, uppercase})
            .production((pb) => pb.tag(Tag.BUILDING))
            .production((pb) => pb.tag(Tag.BUILDING))
            .br;
        }),
        description: 'Increase your steel production 1 step. Copy the PRODUCTION BOXES of UP TO 2 of your cards with building tags.',
        helpText: HELP_TEXT,
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer): boolean {
    // Right now, this just verifies that the player actually has two cards with building tags and
    // production boxes. It does not ensure that there is a play order that allows 2 cards to be
    // played in a row. That would take some work.
    //
    // This will at least ensure that there's at least one card you can play right now.
    //
    // TODO(kberg): Do that. It will require a special case for Small Open Pit Mine, or
    // it will need the same behavior that Mining Area and Mining Rights works.
    return this.getPlayableBuildingCards(player, false).length >= 2 &&
      this.getPlayableBuildingCards(player, true).length >= 1;
  }

  protected override getPlayableBuildingCards(player: IPlayer, canAfford: boolean = true): ReadonlyArray<ICard> {
    return super.getPlayableBuildingCards(player, canAfford).filter((c) => c.name !== CardName.CYBERIA_SYSTEMS);
  }

  public override bespokePlay(player: IPlayer) {
    const firstSet = this.getPlayableBuildingCards(player);
    const selectFirstCard = this.selectBuildingCard(player, firstSet, 'Select first builder card to copy', (card) => {
      const secondSet = this.getPlayableBuildingCards(player).filter((c) => c !== card);
      player.defer(this.selectBuildingCard(player, secondSet, 'Select second card to copy'), Priority.ROBOTIC_WORKFORCE);
      return undefined;
    });

    player.defer(selectFirstCard, Priority.ROBOTIC_WORKFORCE);
    return undefined;
  }
}
