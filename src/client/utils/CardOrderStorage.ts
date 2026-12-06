import {CardModel} from '@/common/models/CardModel';
import {partition} from '@/common/utils/utils';
import {LocalStorageStore} from '@/client/utils/LocalStorageStore';
import {PlayerId} from '@/common/Types';

// Stored as cardName: position
type CardOrder = {[cardName: string]: number};

// Delete card orderings after 90 days without use.
const TTL_MS = 90 * 24 * 60 * 60 * 1000; // 90 days

const store = new LocalStorageStore<CardOrder>({
  prefix: 'cardOrder',
  ttlMs: TTL_MS,
});

// Player ids whose expiry was already extended during this page load.
const refreshed = new Set<PlayerId>();

export class CardOrderStorage {
  /*
   * Returns the stored order for `playerId`, or an empty order.
   *
   * The first read per page load extends the order's expiry.
   */
  public static getCardOrder(playerId: PlayerId): CardOrder {
    const order = store.get(playerId);
    if (order === undefined) {
      return {};
    }
    if (!refreshed.has(playerId)) {
      refreshed.add(playerId);
      store.set(playerId, order);
    }
    return order;
  }

  public static getOrdered(order: CardOrder, cards: ReadonlyArray<CardModel>): ReadonlyArray<CardModel> {
    const [misses, hits] = partition(cards, (card: CardModel) => order[card.name] === undefined);
    hits.sort((a: CardModel, b: CardModel) => {
      return order[a.name] - order[b.name];
    });
    return hits.concat(misses);
  }

  public static updateCardOrder(playerId: string, order: CardOrder): void {
    store.set(playerId, order);
  }
}
