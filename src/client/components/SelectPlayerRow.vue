<template>
  <span class="log-player" :class="'player-bg-color-' + player.color">{{ player.name }}</span>
</template>

<script lang="ts">

import {defineComponent} from 'vue';
import {NamedPlayer} from '@/client/utils/modelUtils';

export default defineComponent({
  name: 'SelectPlayerRow',
  props: {
    player: {
      type: Object as () => NamedPlayer,
      required: true,
    },
  },
});

</script>
