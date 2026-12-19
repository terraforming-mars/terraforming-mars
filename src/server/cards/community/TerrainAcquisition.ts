import {Tag} from '@/common/cards/Tag';
import {IPlayer} from '@/server/IPlayer';
import {PreludeCard} from '@/server/cards/prelude/PreludeCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardName} from '@/common/cards/CardName';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {LogHelper} from '@/server/LogHelper';
import {Size} from '@/common/cards/render/Size';
import {uppercase} from '@/server/cards/Options';
import {RunNTimes} from '@/server/deferredActions/RunNTimes';

export class TerrainAcquisition extends PreludeCard implements IProjectCard {
  constructor() {
    super({
      name: CardName.TERRAIN_ACQUISITION,

      behavior: {
        drawCard: {count: 3, tag: Tag.BUILDING},
      },

      metadata: {
        cardNumber: 'Y26',
        renderData: CardRenderer.builder((b) => {
          b.cards(3, {secondaryTag: Tag.BUILDING}).br;
          b.text('Place 4 of your markers on non-reserved areas.', {size: Size.SMALL, uppercase});
        }),
        description: 'Draw 3 building cards. Place 4 of your markers on non-reserved areas. Only you may place tiles there.',
      },
    });
  }

  public override bespokeCanPlay(player: IPlayer) {
    return player.game.board.getNonReservedLandSpaces().length >= 4;
  }

  public override bespokePlay(player: IPlayer) {
    player.game.defer(new (class extends RunNTimes<void> {
      run() {
        player.defer(() => {
          const spaces = player.game.board.getNonReservedLandSpaces();
          return new SelectSpace('Select space for claim', spaces)
            .andThen((space) => {
              space.player = player;
              LogHelper.logBoardTileAction(player, space, 'land claim');
              this.next();
              return undefined;
            });
        });
        return undefined;
      }
    })(player, 4));
    return undefined;
  }
}
