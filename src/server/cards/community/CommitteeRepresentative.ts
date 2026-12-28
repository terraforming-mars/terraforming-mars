import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';
import {message} from '@/server/logs/MessageBuilder';

export class CommitteeRepresentative extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.COMMITTEE_REPRESENTATIVE,

      behavior: {
        tr: 2,
        turmoil: {sendDelegates: {count: 1}},
      },

      metadata: {
        cardNumber: 'Y35',
        renderData: CardRenderer.builder((b) => {
          b.tr(2).delegates(1).br.br;
          b.award();
        }),
        description: 'Raise your TR 2 steps. Place a delegate. Fund an award for free.',
      },
    });
  }

  // TODO(kberg): Centralize the fund award code into one place.
  public override bespokePlay(player: IPlayer) {
    player.defer(() => {
      const game = player.game;
      // Awards are disabled for 1 player games
      if (game.gameMode === 'solo' || game.allAwardsFunded()) {
        return undefined;
      }
      const funded = game.fundedAwards.map((fa) => fa.award);
      const options = game.awards
        .filter((award) => !funded.includes(award))
        .map((award) => new SelectOption(message('Fund ${0} award', (b) => b.award(award))).andThen(() => {
          game.fundAward(player, award);
          return undefined;
        }));
      return new OrOptions(...options).setTitle('Select award to fund').setButtonLabel('Confirm');
    });
    return undefined;
  }
}
