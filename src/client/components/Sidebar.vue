<template>
  <div class="sidebar-cont sidebar" :class="sideBarClass">
    <div class="tm" :title="$t('Generation Marker')">
      <div class="gen-text" v-i18n>GEN</div>
      <div class="gen-marker">{{ genMarker }}</div>
    </div>
    <div v-if="gameOptions.expansions.turmoil" :title="$t('Ruling Party')">
      <div class="party-name party-name-indicator" :class="rulingPartyClass"> <span v-i18n>{{ rulingParty }}</span></div>
    </div>
    <div class="global-params">
      <GlobalParameterValue :param="globalParameter.TEMPERATURE" :value="temperature" :boardName="gameOptions.boardName" />
      <GlobalParameterValue :param="globalParameter.OXYGEN" :value="oxygen" :boardName="gameOptions.boardName" />
      <GlobalParameterValue :param="globalParameter.OCEANS" :value="oceans" :boardName="gameOptions.boardName" />
      <GlobalParameterValue v-if="gameOptions.expansions.venus" :param="globalParameter.VENUS" :value="venus" :boardName="gameOptions.boardName" />
      <MoonGlobalParameterValue v-if="moonData" :moonData="moonData" />
    </div>
    <div class="sidebar-item preferences-player" :title="$t('Player Color Cube')">
      <div class="preferences-player-inner" :class="[`player-bg-color-${playerColor}`, {active: isAnimated}]"></div>
    </div>

    <a href="#board" :title="$t('Jump to board')">
      <div class="sidebar-item sidebar-item-shortcut">
        <i class="sidebar-icon sidebar-icon--board"></i>
      </div>
    </a>
    <a href="#actions" :title="$t('Jump to actions')">
      <div class="sidebar-item sidebar-item-shortcut">
        <i class="sidebar-icon sidebar-icon--actions"></i>
      </div>
    </a>
    <a href="#cards" :title="$t('Jump to cards')">
      <div class="sidebar-item goto-cards sidebar-item-shortcut-long">
        <i class="sidebar-icon sidebar-icon--cards">
          <div class="deck-size">🂠{{ deckSize }}<br>🗑{{ discardPileSize }}</div>
        </i>
      </div>
    </a>
    <a v-if="coloniesCount > 0" href="#colonies" :title="$t('Jump to colonies')">
      <div class="sidebar-item sidebar-item-shortcut">
        <i class="sidebar-icon sidebar-icon--colonies"></i>
      </div>
    </a>

    <LanguageIcon />

    <div class="sidebar-item sidebar-item--info" :title="$t('Information panel')">
      <i class="sidebar-icon sidebar-icon--info"
        :class="{'sidebar-item--is-active': ui.gamesetup_detail_open}"
        @click="ui.gamesetup_detail_open = !ui.gamesetup_detail_open"
        :title="$t('game setup details')"></i>
      <InfoPanel v-if="ui.gamesetup_detail_open" :gameOptions="gameOptions" :gameMode="gameMode" :lastSoloGeneration="lastSoloGeneration" :deckSize="deckSize" :discardPileSize="discardPileSize" :otherDeckSizes="otherDeckSizes" @close="ui.gamesetup_detail_open=false" />
    </div>

    <a href="help" target="_blank">
      <div class="sidebar-item sidebar-item--help">
        <i class="sidebar-icon sidebar-icon--help" :title="$t('player aid')"></i>
      </div>
    </a>

    <PreferencesIcon />
  </div>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {Color} from '@/common/Color';
import {getPreferences} from '@/client/utils/PreferencesManager';
import {TurmoilModel} from '@/common/models/TurmoilModel';
import {PartyName} from '@/common/turmoil/PartyName';
import InfoPanel from '@/client/components/InfoPanel.vue';
import {GameOptionsModel} from '@/common/models/GameOptionsModel';
import {OtherDeckSizesModel} from '@/common/models/GameModel';
import {GameMode} from '@/common/game/GameMode';
import GlobalParameterValue from '@/client/components/GlobalParameterValue.vue';
import MoonGlobalParameterValue from '@/client/components/moon/MoonGlobalParameterValue.vue';
import {GlobalParameter} from '@/common/GlobalParameter';
import {MoonModel} from '@/common/models/MoonModel';
import PreferencesIcon from '@/client/components/PreferencesIcon.vue';
import LanguageIcon from '@/client/components/LanguageIcon.vue';

export default defineComponent({
  name: 'Sidebar',
  props: {
    gameMode: {
      type: String as () => GameMode,
      required: true,
    },
    gameOptions: {
      type: Object as () => GameOptionsModel,
      required: true,
    },
    actingPlayer: {
      type: Boolean,
    },
    playerColor: {
      type: String as () => Color,
      required: true,
    },
    generation: {
      type: Number,
      required: true,
    },
    coloniesCount: {
      type: Number,
      required: true,
    },
    temperature: {
      type: Number,
      required: true,
    },
    oxygen: {
      type: Number,
      required: true,
    },
    oceans: {
      type: Number,
      required: true,
    },
    venus: {
      type: Number,
      required: true,
    },
    moonData: {
      type: Object as () => MoonModel | undefined,
    },
    turmoil: {
      type: Object as () => TurmoilModel | undefined,
    },
    lastSoloGeneration: {
      type: Number,
      required: true,
    },
    deckSize: {
      type: Number,
      required: true,
    },
    discardPileSize: {
      type: Number,
      required: true,
    },
    otherDeckSizes: {
      type: Object as () => OtherDeckSizesModel,
      required: true,
    },
  },
  components: {
    InfoPanel,
    GlobalParameterValue,
    MoonGlobalParameterValue,
    PreferencesIcon,
    LanguageIcon,
  },
  data() {
    return {
      'ui': {
        'gamesetup_detail_open': false,
      },
      'globalParameter': GlobalParameter,
    };
  },
  computed: {
    isAnimated(): boolean {
      return this.actingPlayer && getPreferences().hide_animated_sidebar === false;
    },
    sideBarClass(): string {
      return this.isAnimated ? 'preferences-acting-player' : 'preferences-nonacting-player';
    },
    genMarker(): string {
      return `${this.generation}`;
    },
    rulingPartyClass(): string | undefined {
      if (this.turmoil?.ruling === undefined) {
        console.warn('no party provided');
        return undefined;
      }
      return `party-name--${this.turmoil.ruling.toLowerCase().split(' ').join('_')}`;
    },
    rulingParty(): string {
      const ruling = this.turmoil?.ruling;
      switch (ruling) {
      case PartyName.MARS:
        return 'Mars';
      case PartyName.SCIENTISTS:
        return 'Science';
      case PartyName.KELVINISTS:
        return 'Kelvin';
      case undefined:
        return '???';
      default:
        return ruling;
      }
    },
  },
});

</script>
