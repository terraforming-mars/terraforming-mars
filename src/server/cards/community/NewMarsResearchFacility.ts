import {Resource} from '@/common/Resource';
import {oneWayDifference} from '@/common/utils/utils';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {SelectCard} from '@/server/inputs/SelectCard';
import {keep} from '@/server/deferredActions/ChooseCards';

export class NewMarsResearchFacility extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.NEW_MARS_RESEARCH_FACILITY,

      metadata: {
        cardNumber: 'Y25',
        renderData: CardRenderer.builder((b) => {
          b.cards(6).colon().megacredits(3).asterix();
        }),
        description: 'Draw 6 cards and keep any number of them. For each card discarded this way, gain 3 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.game.projectDeck.canDraw(6);
  }

  public override bespokePlay(player: IPlayer) {
    const game = player.game;
    const cards = game.projectDeck.drawN(game, 6);
    return new SelectCard('Select cards to keep', 'Keep', cards, {min: 0, max: cards.length, played: false})
      .andThen((selected) => {
        const discarded = oneWayDifference(cards, selected);
        keep(player, selected, discarded);
        player.stock.add(Resource.MEGACREDITS, discarded.length * 3, {log: true});
        return undefined;
      });
  }
}
