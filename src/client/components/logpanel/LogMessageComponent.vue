<template>
  <li v-if="message !== undefined && message.data !== undefined && message.message !== undefined" @click.prevent="$emit('click')">
    <span v-if="(message.type ?? LogMessageType.DEFAULT) === LogMessageType.DEFAULT" :title="when" v-html="icon"></span>
    <template v-for="(data, idx) in entries" :key="idx">
      <span class="log-plain-text" v-if="typeof(data) === 'string'" v-html="inlineMarkdown(data)"></span>
      <span v-else>
        <span v-if="data.type === undefined || data.value === undefined"></span>
        <span v-else-if="data.type === LogMessageDataType.PLAYER" class="log-player" :class="'player-bg-color-' + data.value"> {{ getPlayerName(data.value) }} </span>
        <span v-else-if="data.type === LogMessageDataType.CARD" v-html="cardToHtml(data)"></span>
        <span v-else-if="data.type === LogMessageDataType.GLOBAL_EVENT" class="log-card background-color-global-event" v-i18n>
          {{ data.value }}
        </span>
        <span v-else-if="data.type === LogMessageDataType.TILE_TYPE" v-i18n>
          {{ tileTypeToString[data.value] }}
        </span>
        <span v-else-if="data.type === LogMessageDataType.COLONY" class="log-card background-color-colony" v-i18n>
          {{ data.value }}
        </span>
        <span v-else-if="data.type === LogMessageDataType.UNDERGROUND_TOKEN" class="log-excavation-token" v-i18n>
          {{ undergroundResourceTokenDescription[data.value] }}
        </span>
        <span v-else-if="data.type === LogMessageDataType.SPACE" class="log-space-id" @click.prevent="$emit('spaceClicked', data.value)">
          <svg width="20" height="14" viewBox="0 0 28 38">
            <circle cx="14" cy="19" r="16" stroke="black" stroke-width="1" transform="translate(0, 2)" :fill="data.value.startsWith('m') ? 'gray' : '#b7410e'" />
          </svg>
          {{ spaceName(data.value) }}
        </span>
        <span v-else-if="data.type === LogMessageDataType.CARDS" v-html="cardsToHtml(data)"></span>

        <span v-else-if="data.type === LogMessageDataType.RESOURCE" v-html="inlineMarkdown(`:r:${data.value}:`)"></span>
        <span v-else-if="data.type === LogMessageDataType.PRODUCTION" v-html="inlineMarkdown(`:p:${data.value}:`)"></span>
        <span v-else-if="data.type === LogMessageDataType.CARD_RESOURCE" v-html="inlineMarkdown(`:cr:${cardResourceName(data.value)}:`)"></span>
        <span v-else-if="data.type === LogMessageDataType.RAW_STRING">{{ data.value }}</span>
        <span v-else-if="data.type === LogMessageDataType.MARKDOWN" v-html="renderIcons(data.value)"></span>
        <span v-else-if="data.type === LogMessageDataType.STRING && isAridorTag(data)"
          class="log-tag mr-0" :class="'tag-' + data.value" role="img" :aria-label="$t(data.value)" :title="$t(data.value)">
          <span class="text-assistive">{{ $t(data.value) }}</span>
        </span>
        <span v-else-if="data.type === LogMessageDataType.STRING" v-html="inlineMarkdown($t(data.value))"></span>
        <span v-else v-i18n>{{ data.value }}</span>
      </span>
    </template>
  </li>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {Color} from '@/common/Color';
import {CardName} from '@/common/cards/CardName';
import {CardType} from '@/common/cards/CardType';
import {ALL_TAGS} from '@/common/cards/Tag';
import {LogMessage} from '@/common/logs/LogMessage';
import {LogMessageType} from '@/common/logs/LogMessageType';
import {LogMessageData, LogMessageDataAttrs} from '@/common/logs/LogMessageData';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {ViewModel} from '@/common/models/PlayerModel';
import {tileTypeToString} from '@/common/TileType';
import {Log} from '@/common/logs/Log';
import {getCard} from '@/client/cards/ClientCardManifest';
import {undergroundResourceTokenDescription} from '@/common/underworld/UndergroundResourceToken';
import {SpaceId} from '@/common/Types';
import {spacesById} from '@/client/utils/spacesById';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {gameLocaleToIntlLocale} from '@/client/utils/LocaleUtils';
import {range} from '@/common/utils/utils';
import {renderIcons, renderMarkdown} from '@/client/markdown/markdown';
import {CardResource} from '@/common/CardResource';
import {getPlayerName} from '@/client/utils/modelUtils';

const cardTypeToCss: Record<CardType, string | undefined> = {
  event: 'background-color-events',
  corporation: 'background-color-corporation',
  active: 'background-color-active',
  automated: 'background-color-automated',
  prelude: 'background-color-prelude',
  ceo: 'background-color-ceo',
  standard_project: 'background-color-standard-project',
  standard_action: 'background-color-standard-project',
  proxy: undefined,
};

export default defineComponent({
  name: 'LogMessageComponent',
  emits: ['click', 'spaceClicked'],
  props: {
    message: {
      type: Object as () => LogMessage,
      required: true,
    },
    viewModel: {
      type: Object as () => ViewModel,
      required: true,
    },
  },
  methods: {
    inlineMarkdown(text: string): string {
      return renderMarkdown(text, {inline: true, translate: false});
    },
    renderIcons(text: string): string {
      return renderIcons(text);
    },
    // Matches the card-resource-* CSS classes, e.g. Syndicate Fleet -> syndicate-fleet.
    cardResourceName(resource: CardResource): string {
      return resource.toLowerCase().replaceAll(' ', '-');
    },
    spaceName(id: SpaceId): string {
      const game = this.viewModel.game;
      const spaces = id.startsWith('m') ? game.moon?.spaces : game.spaces;
      if (spaces === undefined) {
        return 'n/a';
      }
      return spacesById(spaces).get(id)?.a9 ?? 'n/a';
    },
    cardToHtml(data: LogMessageData & {type: LogMessageDataType.CARD, value: CardName}) {
      return this.innerCardToHtml(data.value, data.attrs);
    },
    cardsToHtml(data: LogMessageData & {type: LogMessageDataType.CARDS, value: ReadonlyArray<CardName>}) {
      if (data.attrs?.ellipsis) {
        return '<span class="log-card background-color-standard-project">...</span>';
      }
      const cardHtmls = data.value.map((cardName) => this.innerCardToHtml(cardName, data.attrs));
      const htmlsAsIndexes = range(cardHtmls.length).map(String);
      // These parts will be either type 'element', or type 'literal'.
      // The 'element' parts represent the indexes of the cards (which will be filled in later)
      // The 'literal' parts represent the text that combines everything together.
      //
      // So for English, if the cards are Algae , Birds, and Celestic, it returns
      // ["Algae, ", "Birds, ", "and ", "Celestic"] with types ["element", "element", "literal", "element"]
      //
      // The tests show what this produces.
      const parts = this.formatter.formatToParts(htmlsAsIndexes);
      return parts
        .map((part) => part.type === 'element' ? cardHtmls[Number(part.value)] : part.value)
        .join('');
    },
    innerCardToHtml(cardName: CardName, attrs?: LogMessageDataAttrs) {
      const card = getCard(cardName);
      if (card === undefined) {
        return '';
      }

      const suffixFreeCardName = card.name.split(':')[0];
      const className = cardTypeToCss[card.type];

      if (className === undefined) {
        return suffixFreeCardName;
      }
      let tagHTML = '';
      if (attrs?.tags === true) {
        tagHTML = '&nbsp;' + (card.tags.map((tag) => `<div class="log-tag tag-${tag}"></div>`).join(' '));
      }

      let costHTML = '';
      if (attrs?.cost === true) {
        costHTML = `<span>&nbsp;<div class="log-resource-megacredits">${card.cost}</div></span>`;
      }
      return '<span class="log-card '+ className + '">' + this.$t(suffixFreeCardName) + tagHTML + costHTML +'</span>';
    },
    isAridorTag(data: LogMessageData) {
      const [, card, tag] = this.message.data;
      return data === tag && card?.type === LogMessageDataType.CARD && card.value === CardName.ARIDOR &&
        ALL_TAGS.some((value) => value === data.value);
    },
    getPlayerName(color: Color) {
      return getPlayerName(this.viewModel, color) ?? color;
    },
  },
  computed: {
    entries() {
      if (this.message === undefined) {
        return [];
      }
      const e = {
        message: this.$t(this.message.message),
        data: this.message.data,
      };
      return Log.parse(e);
    },
    when() {
      return new Date(this.message.timestamp).toLocaleString();
    },
    icon() {
      return this.message.playerId === undefined ? '&#x1f551;' : '&#x1f4ac;';
    },
    LogMessageType(): typeof LogMessageType {
      return LogMessageType;
    },
    LogMessageDataType(): typeof LogMessageDataType {
      return LogMessageDataType;
    },
    undergroundResourceTokenDescription(): typeof undergroundResourceTokenDescription {
      return undergroundResourceTokenDescription;
    },
    tileTypeToString(): typeof tileTypeToString {
      return tileTypeToString;
    },
    formatter(): Intl.ListFormat {
      return new Intl.ListFormat(gameLocaleToIntlLocale(getPreferences().lang), {type: 'conjunction', style: 'long'});
    },
  },
});
</script>
