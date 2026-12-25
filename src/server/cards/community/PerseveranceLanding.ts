import {Tag} from '@/common/cards/Tag';
import {CardType} from '@/common/cards/CardType';
import {CardName} from '@/common/cards/CardName';
import {TileType} from '@/common/TileType';
import {AdjacencyBonus} from '@/server/ares/AdjacencyBonus';
import {Card} from '@/server/cards/Card';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {CardRenderer} from '@/server/cards/render/CardRenderer';

export class PerseveranceLanding extends Card implements IProjectCard {
  constructor(
    name = CardName.PERSEVERANCE_LANDING,
    adjacencyBonus: AdjacencyBonus | undefined = undefined,
    metadata = {
      cardNumber: 'Z01',
      renderData: CardRenderer.builder((b) => {
        b.tile(TileType.PERSEVERANCE_LANDING, true).br;
      }),
      description: 'Place this tile NEXT TO NO OTHER TILE.',
    }) {
    super({
      type: CardType.AUTOMATED,
      name,
      tags: [Tag.SPACE],
      cost: 1,

      behavior: {
        tile: {
          type: TileType.PERSEVERANCE_LANDING,
          on: 'isolated',
          adjacencyBonus: adjacencyBonus,
        },
      },

      adjacencyBonus,
      metadata,
    });
  }
}
