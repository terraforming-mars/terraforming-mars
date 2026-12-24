import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {PreludesExpansion} from '@/server/preludes/PreludesExpansion';

export class GamblingHouse extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.GAMBLING_HOUSE,

      behavior: {
        stock: {megacredits: 5},
      },

      metadata: {
        cardNumber: 'Y19',
        renderData: CardRenderer.builder((b) => {
          b.prelude().br.br.br.megacredits(5);
        }),
        description: 'Draw and play another prelude card. Gain 5 M€.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    if (!player.game.preludeDeck.canDraw(1)) {
      this.addWarning('deckTooSmall');
    }
    return true;
  }

  public override bespokePlay(player: IPlayer) {
    const game = player.game;
    const cards = game.preludeDeck.drawN(game, 1);
    if (cards.length === 0) {
      return undefined;
    }
    return PreludesExpansion.selectPreludeToPlay(player, cards);
  }
}
