<!-- MarsBot as a row in the player overview. Uses PlayerInfo's classes so it matches the player rows. -->
<template>
  <div class="player-info marsbot-row" :class="colorClass">
    <div class="player-status-and-res">
      <div class="player-status">
        <div class="player-info-details">
          <div class="player-info-name">{{ player.name }}</div>
        </div>
      </div>
      <div class="resource-items-cont">
        <div class="resource-item resource-item--megacredits">
          <div class="resource-item-stock">
            <span class="resource-icon resource-icon--megacredits tooltip tooltip-bottom" :data-tooltip="$t('MegaCredits (M€)')"></span>
            <div class="resource-item-stock-count">{{ player.megacredits }}</div>
          </div>
        </div>
        <div v-for="deck in decks" :key="deck.label" class="resource-item marsbot-deck">
          <div class="resource-item-stock">
            <span class="resource-icon tooltip tooltip-bottom" :data-tooltip="$t(deck.tooltip)"></span>
            <div class="resource-item-stock-count">{{ deck.size }}</div>
          </div>
          <div class="resource-item-prod">
            <span class="resource-item-prod-count" v-i18n>{{ deck.label }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="player-tags">
      <div class="player-tags-main">
        <TagCount tag="vp" :count="showVp ? player.victoryPointsBreakdown.total : '?'" :size="'big'" :type="'main'" />
        <TagCount tag="tr" :count="player.terraformRating" :size="'big'" :type="'main'" />
      </div>
      <div class="player-tags-secondary">
        <div v-for="(track, index) in marsBot.tracks" :key="index" class="tag-display marsbot-track-box tooltip tooltip-bottom" :data-tooltip="trackTooltip(track)">
          <div class="marsbot-track-box-tags">
            <div v-for="tag in track.tags" :key="tag" class="tag-count tag-size-big tag-type-secondary" :class="'tag-' + tag"></div>
          </div>
          <span class="tag-count-display">{{ track.position }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {MarsBotModel, MarsBotTrackModel} from '@/common/models/MarsBotModel';
import {PublicPlayerModel} from '@/common/models/PlayerModel';
import {playerColorClass} from '@/common/utils/utils';
import {translateTextWithParams} from '@/client/directives/i18n';
import TagCount from '@/client/components/TagCount.vue';

export default defineComponent({
  name: 'MarsBotRow',
  components: {
    TagCount,
  },
  props: {
    player: {
      type: Object as () => PublicPlayerModel,
      required: true,
    },
    marsBot: {
      type: Object as () => MarsBotModel,
      required: true,
    },
    showVp: {
      type: Boolean,
      required: true,
    },
  },
  computed: {
    colorClass(): string {
      return playerColorClass(this.player.color, 'bg_transparent');
    },
    decks(): Array<{label: string, tooltip: string, size: number}> {
      return [
        {label: 'Action', tooltip: 'Action Deck', size: this.marsBot.actionDeckSize},
        {label: 'Bonus', tooltip: 'Bonus Deck', size: this.marsBot.bonusDeckSize},
      ];
    },
  },
  methods: {
    trackTooltip(track: MarsBotTrackModel): string {
      const names = track.tags.map((tag) => this.$t(tag)).join(', ');
      return translateTextWithParams('${0} track', [names]);
    },
  },
});
</script>

<style scoped lang="less">
// Nothing opens on click, unlike a player's name.
.marsbot-row .player-info-details .player-info-name {
  cursor: default;
}
// A player's row has the card buttons here, which keep the VP off the last resource box.
.marsbot-row .resource-items-cont {
  margin-right: 10px;
}
.marsbot-deck .resource-icon {
  background: url(/assets/resources/card.png) center / contain no-repeat;
}
.marsbot-deck .resource-item-prod-count {
  font-size: 10px;
  text-transform: uppercase;
}
.marsbot-track-box {
  background: rgba(0, 0, 0, 0.45);
  border-radius: 6px;
  padding: 5px 6px 4px;
  margin-right: 4px;
}
.marsbot-track-box-tags {
  display: flex;
  gap: 3px;
}
.marsbot-track-box-tags .tag-count {
  margin: 0;
}
.marsbot-track-box .tag-count-display {
  margin-top: 6px;
}
</style>
