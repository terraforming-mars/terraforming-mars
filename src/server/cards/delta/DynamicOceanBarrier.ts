import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {Tag} from '@/common/cards/Tag';
import {Phase} from '@/common/Phase';
import {Board} from '@/server/boards/Board';
import {BoardType} from '@/server/boards/BoardType';
import {Space} from '@/server/boards/Space';
import {Card} from '@/server/cards/Card';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';
import {DeltaProjectExpansion} from '@/server/delta/DeltaProjectExpansion';
import {IPlayer} from '@/server/IPlayer';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectOption} from '@/server/inputs/SelectOption';

const FREE_ADVANCE = {energyCost: 0};
const ADVANCE_WITH_WAIVER = {energyCost: 1, tagWaivers: 1};

export class DynamicOceanBarrier extends Card implements IProjectCard {
  constructor() {
    super({
      name: CardName.DYNAMIC_OCEAN_BARRIER,
      type: CardType.ACTIVE,
      cost: 8,
      tags: [Tag.BUILDING],
      metadata: {
        cardNumber: 'DP03',
        renderData: CardRenderer.builder((b) => {
          b.effect('Whenever you place an ocean tile, you may advance one step on the Delta Project track for free. If you are missing one required tag, you may spend 1 energy to ignore it for this move.', (eb) => {
            eb.oceans(1).startEffect.plate('Delta track').asterix();
          });
        }),
      },
    });
  }

  public onTilePlaced(cardOwner: IPlayer, activePlayer: IPlayer, space: Space, boardType: BoardType): void {
    if (cardOwner !== activePlayer || boardType !== BoardType.MARS ||
      cardOwner.game.phase === Phase.SOLAR || !Board.isUncoveredOceanSpace(space)) {
      return;
    }

    cardOwner.defer(() => {
      const free = DeltaProjectExpansion.canAdvance(cardOwner, 1, FREE_ADVANCE);
      const move = free ? FREE_ADVANCE : ADVANCE_WITH_WAIVER;
      if (!free && !DeltaProjectExpansion.canAdvance(cardOwner, 1, move)) {
        return undefined;
      }
      const title = free ?
        'Advance one step on the Delta Project track for free' :
        'Spend 1 energy to advance one step on the Delta Project track and waive one required tag';
      return new OrOptions(
        new SelectOption(title, 'Advance').andThen(() => {
          DeltaProjectExpansion.advance(cardOwner, 1, move);
          return undefined;
        }),
        new SelectOption('Skip', 'Skip'),
      ).setTitle(this.name);
    });
  }
}
