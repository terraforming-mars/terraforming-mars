import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {TileType} from '@/common/TileType';
import {CardName} from '@/common/cards/CardName';
import {PerseveranceLanding} from '@/server/cards/community/PerseveranceLanding';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class PerseveranceLandingAres extends PerseveranceLanding {
  constructor() {
    super(
      CardName.PERSEVERANCE_LANDING_ARES,
      {bonus: [SpaceBonus.MEGACREDITS]},
      {
        cardNumber: 'Z01',
        renderData: CardRenderer.builder((b) => {
          b.tile(TileType.PERSEVERANCE_LANDING, false, true).br;
        }),
        description: 'Place this tile NEXT TO NO OTHER TILE. The tile grants an ADJACENCY BONUS of 1 M€.',
      });
  }
}
