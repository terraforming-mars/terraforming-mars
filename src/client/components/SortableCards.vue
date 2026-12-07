<template>
  <div>
    <div v-if="experimentalUI" v-i18n>
      <label>
        <input type="checkbox" v-model="showReorder"> Reorder Cards
      </label>
    </div>
    <div class="sortable-cards">
      <div ref="draggers" :class="{ 'dragging': Boolean(dragCard) }" v-for="(card, index) in getSortedCards()" :key="card.name" draggable="true" @dragend="onDragEnd()" @dragstart="onDragStart(card.name)" @dragover.prevent="onDragOver(card.name, $event)">
        <div ref="cardbox" class="cardbox" @click="clickMethod">
          <Card :card="card" />
          <div v-if="showReorder" class="reorder-banners-container">
            <div class="reorder-banners-left" v-if="index > 0"></div>
            <div class="reorder-banners-right" v-if="index < cards.length - 1"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import Card from '@/client/components/card/Card.vue';
import {CardName} from '@/common/cards/CardName';
import {CardModel} from '@/common/models/CardModel';
import {CardOrderStorage} from '@/client/utils/CardOrderStorage';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {comparing} from '@/common/utils/Ordering';
import {SortOrder, sortCards} from '@/client/utils/SortOrder';
import {PlayerId} from '@/common/Types';

type DataModel = {
  /** When true use the point-and-click reorder UI */
  showReorder: boolean;
  /** Mapping from card name to its order */
  cardOrder: {[x: string]: number};
  /** When defined, it is the name of the card being dragged. */
  dragCard: CardName | undefined;
};

/**
 * Returns the stored order for `cards`, with any cards missing from storage placed at the end.
 */
function initialCardOrder(playerId: PlayerId, cards: ReadonlyArray<CardModel>): {[x: string]: number} {
  const cache = CardOrderStorage.getCardOrder(playerId);
  const cardOrder: {[x: string]: number} = {};
  const keys = Object.keys(cache);
  let max = 0;
  for (const key of keys) {
    if (cards.find((card) => card.name === key) !== undefined) {
      cardOrder[key] = cache[key];
      max = Math.max(max, cache[key]);
    }
  }
  max++;
  for (const card of cards) {
    if (cardOrder[card.name] === undefined) {
      cardOrder[card.name] = max++;
    }
  }
  return cardOrder;
}

export default defineComponent({
  name: 'SortableCards',
  components: {
    Card,
  },
  props: {
    cards: {
      type: Array as () => Array<CardModel>,
      required: true,
    },
    playerId: {
      type: String as () => PlayerId,
      required: true,
    },
    /**
     * Current sort order, or undefined once the player reorders by hand.
     *
     * Changing it re-sorts the cards.
     */
    sortOrder: {
      type: Object as () => SortOrder | undefined,
      required: false,
    },
  },
  emits: ['update:sortOrder'],
  watch: {
    cards(cards: Array<CardModel>): void {
      this.cardOrder = initialCardOrder(this.playerId, cards);
    },
    sortOrder(sortOrder: SortOrder | undefined): void {
      if (sortOrder !== undefined) {
        this.sortBy(sortOrder);
      }
    },
  },
  data(): DataModel {
    return {
      showReorder: false,
      cardOrder: initialCardOrder(this.playerId, this.cards),
      dragCard: undefined,
    };
  },
  methods: {
    getSortedCards() {
      return CardOrderStorage.getOrdered(
        this.cardOrder,
        this.cards,
      );
    },
    sortBy(sortOrder: SortOrder): void {
      sortCards(this.getSortedCards(), sortOrder).forEach((card, index) => this.cardOrder[card.name] = index + 1);
      CardOrderStorage.updateCardOrder(this.playerId, this.cardOrder);
    },
    onDragStart(source: CardName): void {
      this.dragCard = source;
    },
    onDragEnd(): void {
      this.dragCard = undefined;
    },
    onDragOver(source: CardName, event: DragEvent): void {
      if (this.dragCard === undefined || source === this.dragCard) {
        return;
      }

      const cardNames = this.getSortedCards().map((card) => card.name);
      const dragIndex = cardNames.indexOf(this.dragCard);
      if (dragIndex === -1) {
        return;
      }

      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const insertAfter = event.clientX >= rect.left + rect.width / 2;
      const draggedCard = cardNames.splice(dragIndex, 1)[0];
      cardNames.splice(cardNames.indexOf(source) + (insertAfter ? 1 : 0), 0, draggedCard);
      cardNames.forEach((cardName, index) => this.cardOrder[cardName] = index + 1);
      this.$emit('update:sortOrder');
      CardOrderStorage.updateCardOrder(this.playerId, this.cardOrder);
    },
    doNotDragAndDropOnReorder() {
      return this.showReorder ? 'do-not-drag-and-drop' : '';
    },
    clickMethod(e: MouseEvent) {
      if (!this.showReorder) {
        return;
      }
      const target = e.currentTarget as HTMLElement;
      if (!target) {
        return;
      }
      if (target.matches('.sortable-cards *')) {
        const rect = target.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const direction = x <= 0.25 ? -1.5 : x >= 0.75 ? 1.5 : null;
        if (direction) {
          const cardTitle = target.querySelector('.card-title');
          if (cardTitle) {
            const textContent = cardTitle.textContent;
            if (textContent) {
              const thisCard = textContent.trim();
              this.cardOrder[thisCard] += direction;
              Object.entries(this.cardOrder)
                .sort(comparing((entry) => entry[1]))
                .forEach((entry, i) => {
                  this.cardOrder[entry[0]] = i+1;
                });
              this.$emit('update:sortOrder');
              CardOrderStorage.updateCardOrder(this.playerId, this.cardOrder);
            }
          }
        }
      }
    },
  },
  computed: {
    experimentalUI(): boolean {
      return getPreferences().experimental_ui;
    },
  },
});
</script>
