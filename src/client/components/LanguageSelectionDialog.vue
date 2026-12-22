<template>
  <div class="preferences-panel preferences-panel--language-switcher">
    <div class="preferences-panel-item form-group">
      <div class="preferences_panel_langs">
        <label class="form-radio" v-for="lang in ALL_LANGUAGES" :key="lang">
          <div
            :key="lang"
            :class="`language-icon language-icon-for-switcher language-icon--${lang}`"
            :title="LANGUAGES[lang][1]"
            @click="switchLanguageTo(lang)"
          ></div>
          <span class="language-text" @click="switchLanguageTo(lang)">
            &nbsp;({{ lang }}) {{ LANGUAGES[lang][0] }}
            <span v-if="progress[lang] !== undefined" class="language-progress">{{ progress[lang] }}%</span>
          </span>
        </label>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';

import {PreferencesManager} from '@/client/utils/PreferencesManager';
import {ALL_LANGUAGES, LANGUAGES} from '@/common/constants';
import progress from '@/genfiles/translation_progress.json';

export default defineComponent({
  name: 'LanguageSelectionDialog',
  props: {
    preferencesManager: {
      type: Object as () => PreferencesManager,
      required: true,
    },
  },
  methods: {
    switchLanguageTo(langId: string) {
      this.preferencesManager.set('lang', langId);
      window.location.reload();
    },
  },
  computed: {
    ALL_LANGUAGES(): typeof ALL_LANGUAGES {
      return ALL_LANGUAGES;
    },
    LANGUAGES(): typeof LANGUAGES {
      return LANGUAGES;
    },
    progress(): typeof progress {
      return progress;
    },
  },
});
</script>
