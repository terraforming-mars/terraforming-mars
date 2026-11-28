<template>
  <span v-if="player !== undefined" class="log-player" :class="'player-bg-color-' + player.color">{{ player.name }}</span>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {PublicPlayerModel} from '@/common/models/PlayerModel';

export default defineComponent({
  name: 'SelectPlayerRow',
  props: {
    player: {
      type: Object as () => PublicPlayerModel | undefined,
      required: true,
    },
  },
});

</script>
