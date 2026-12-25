<template>
  <span>
    <template v-for="(part, idx) in parts" :key="idx">
      <template v-if="typeof part === 'string'">{{ part }}</template>
      <SelectPlayerRow v-else-if="part?.type === LogMessageDataType.PLAYER" :player="definedOrThrow(getPlayerOrMarsBot(props.playerView, part.value))" />
      <template v-else>{{ $t({message: '${0}', data: [part]}) }}</template>
    </template>
  </span>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Message} from '@/common/logs/Message';
import {Log} from '@/common/logs/Log';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {$t} from '@/client/directives/i18n';
import SelectPlayerRow from '@/client/components/SelectPlayerRow.vue';
import {getPlayerOrMarsBot} from '@/client/utils/modelUtils';
import { definedOrThrow } from '@/common/utils/utils';

const props = defineProps<{
  title: string | Message;
  playerView: PlayerViewModel;
}>();

const parts = computed(() => {
  if (typeof props.title === 'string') {
    return [$t(props.title)];
  }
  return Log.parse({message: $t(props.title.message), data: props.title.data});
});
</script>
