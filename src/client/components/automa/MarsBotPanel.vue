<!-- MarsBot's tracks, shown under its row in the player overview. -->
<template>
  <div class="marsbot-panel">
    <h2 class="marsbot-title" v-i18n>MarsBot tracks</h2>
    <div v-if="showVp" class="marsbot-vp-sources">
      <span v-for="source in vpSources" :key="source.label" class="marsbot-vp-source"><span v-i18n>{{ source.label }}</span> <b>{{ source.vp }}</b></span>
    </div>
    <div class="marsbot-tracks">
      <div v-for="(track, trackIndex) in model.tracks" :key="trackIndex" class="marsbot-track">
        <div class="marsbot-track-label">
          <div v-for="tag in track.tags" :key="tag" class="marsbot-tag tooltip tooltip-bottom" :class="'tag-' + tag" :data-tooltip="$t(tag)"></div>
        </div>
        <span class="marsbot-track-pos">{{ track.position }}</span>
        <div class="marsbot-track-squares">
          <div
            v-for="i in trackLength(track)"
            :key="i"
            class="marsbot-square"
            :class="{
              filled: i <= track.position,
              'has-action': getAction(track, i) !== undefined,
            }"
            :title="getActionTooltip(track, i)"
          >
            <template v-for="icon in actionIcon(track, i)" :key="icon.className">
              <span class="marsbot-action-icon" :class="icon.className">{{ icon.text }}</span>
              <span v-if="icon.count" class="marsbot-action-count">{{ icon.count }}</span>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {TrackAction} from '@/common/automa/AutomaTypes';
import {MarsBotModel, MarsBotTrackModel} from '@/common/models/MarsBotModel';
import {translateTextWithParams} from '@/client/directives/i18n';

const ACTION_LABELS: Partial<Record<TrackAction, string>> = {
  'greenery': 'Place greenery',
  'ocean': 'Place ocean',
  'city': 'Place city',
  'temperature': 'Raise temperature',
  'temperature2': 'Raise temperature 2 steps',
  'milestone': 'Claim milestone',
  'award': 'Fund award',
  'advance': 'Advance 1 more',
  'venus': 'Raise Venus',
  'venus2': 'Raise Venus 2 steps',
  'floater': 'Gain 1 floater',
  'floater2': 'Gain 2 floaters',
  'colony': 'Place colony',
};

/** Actions drawn with their one-step icon and a "2". */
const TWO_STEP_ACTIONS: ReadonlyArray<TrackAction> = ['temperature2', 'venus2', 'floater2'];

/** Text shown in place of an icon. */
const ACTION_TEXT: Partial<Record<TrackAction, string>> = {
  'milestone': 'M',
  'award': 'A',
  'advance': '»',
};

/** An action square's icon. */
type ActionIcon = {className: string, text: string, count: string};

export default defineComponent({
  name: 'MarsBotPanel',
  props: {
    model: {
      type: Object as () => MarsBotModel,
      required: true,
    },
    showVp: {
      type: Boolean,
      required: true,
    },
  },
  computed: {
    vpSources(): Array<{label: string, vp: number}> {
      const breakdown = this.model.vpBreakdown;
      return [
        {label: 'TR', vp: breakdown.terraformRating},
        {label: 'Milestones', vp: breakdown.milestones},
        {label: 'Awards', vp: breakdown.awards},
        {label: 'Greenery', vp: breakdown.greenery},
        {label: 'Cities', vp: breakdown.city},
        ...breakdown.detailsCards.map((line) => ({label: line.cardName, vp: line.victoryPoint})),
      ].filter((source) => source.vp);
    },
  },
  methods: {
    trackLength(track: MarsBotTrackModel): number {
      return track.layout ? track.layout.length - 1 : 18;
    },
    getAction(track: MarsBotTrackModel, position: number): TrackAction | undefined {
      if (!track.layout) {
        return undefined;
      }
      // JSON sends the empty squares as null.
      return track.layout[position] ?? undefined;
    },
    /*
     * Lists the icon of the action at `position`: one icon, or none on a square without an action.
     *
     * A list so the template can bind it with v-for instead of calling getAction again.
     */
    actionIcon(track: MarsBotTrackModel, position: number): Array<ActionIcon> {
      const action = this.getAction(track, position);
      if (action === undefined) {
        return [];
      }
      return [{className: this.actionClass(action), text: ACTION_TEXT[action] ?? '', count: this.actionCount(action)}];
    },
    /*
     * Names the CSS class that picks the action's icon.
     *
     * A track advance takes the tag's own class, `tag-<tag>`.
     */
    actionClass(action: TrackAction): string {
      if (action.startsWith('tag_')) {
        return 'tag-' + action.slice(4);
      }
      if (this.trSteps(action) !== undefined) {
        return 'marsbot-action-icon--tr';
      }
      if (TWO_STEP_ACTIONS.includes(action)) {
        return 'marsbot-action-icon--' + action.slice(0, -1);
      }
      return 'marsbot-action-icon--' + action;
    },
    /* Numbers the corner of the action's square: its TR steps, 2 for a two-step action, or nothing. */
    actionCount(action: TrackAction): string {
      return this.trSteps(action) ?? (TWO_STEP_ACTIONS.includes(action) ? '2' : '');
    },
    /* Gets the TR steps of a `tr<n>` action. Undefined for any other action. */
    trSteps(action: TrackAction): string | undefined {
      return /^tr(\d)$/.exec(action)?.[1];
    },
    getActionTooltip(track: MarsBotTrackModel, position: number): string {
      const action = this.getAction(track, position);
      if (!action) {
        return translateTextWithParams('Position ${0}', [String(position)]);
      }
      if (action.startsWith('tag_')) {
        return translateTextWithParams('Advance ${0} track', [this.$t(action.slice(4))]);
      }
      const steps = this.trSteps(action);
      if (steps !== undefined) {
        return translateTextWithParams('Raise TR +${0}', [steps]);
      }
      const label = ACTION_LABELS[action];
      return label ? this.$t(label) : action;
    },
  },
});
</script>
