<template>
  <div class="players-overview" :class="{'players-overview--marsbot': marsBotPlayer !== undefined}" v-if="hasPlayers">
    <OverviewSettings />
    <div class="other-player" v-if="thisPlayer === undefined || players.length > 1">
      <div v-for="(otherPlayer, index) in playersInOrder" :key="otherPlayer.color">
        <OtherPlayer v-if="thisPlayer === undefined || otherPlayer.color !== thisPlayer.color" :player="otherPlayer" :playerIndex="index" />
      </div>
    </div>
    <PlayerInfo v-for="(p, index) in playersInOrder"
      :player="p"
      :key="p.color"
      :playerView="playerView"
      :firstForGen="getIsFirstForGen(p)"
      :actionLabel="getActionLabel(p)"
      :playerIndex="index" />
    <div v-if="players.length > 1 && thisPlayer !== undefined" class="player-divider"></div>
    <PlayerInfo
      v-if="thisPlayer !== undefined"
      :player="thisPlayer"
      :key="thisPlayer.color"
      :playerView="playerView"
      :firstForGen="getIsFirstForGen(thisPlayer)"
      :actionLabel="getActionLabel(thisPlayer)"
      :playerIndex="-1" />
    <MarsBotRow v-if="marsBotPlayer?.marsBot" :player="marsBotPlayer" :marsBot="marsBotPlayer.marsBot" :showVp="showMarsBotVp" />
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import PlayerInfo from '@/client/components/overview/PlayerInfo.vue';
import OverviewSettings from '@/client/components/overview/OverviewSettings.vue';
import OtherPlayer from '@/client/components/OtherPlayer.vue';
import MarsBotRow from '@/client/components/automa/MarsBotRow.vue';
import {ViewModel, PublicPlayerModel} from '@/common/models/PlayerModel';
import {ActionLabel} from '@/client/components/overview/ActionLabel';
import {Phase} from '@/common/Phase';
import {Color} from '@/common/Color';

const SHOW_NEXT_LABEL_MIN = 2;

export const playerIndex = (
  color: Color,
  players: Array<PublicPlayerModel>,
): number => {
  for (let idx = 0; idx < players.length; idx++) {
    if (players[idx].color === color) {
      return idx;
    }
  }
  return -1;
};

export default defineComponent({
  name: 'PlayersOverview',
  props: {
    playerView: {
      type: Object as () => ViewModel,
      required: true,
    },
  },
  computed: {
    /** The players with a regular row. MarsBot has a row of its own. */
    players(): Array<PublicPlayerModel> {
      return this.playerView.players.filter((player) => player.marsBot === undefined);
    },
    marsBotPlayer(): PublicPlayerModel | undefined {
      return this.playerView.players.find((player) => player.marsBot !== undefined);
    },
    thisPlayer(): PublicPlayerModel | undefined {
      return this.playerView.thisPlayer;
    },
    hasPlayers(): boolean {
      return this.players.length > 0;
    },
    showMarsBotVp(): boolean {
      // Hidden only while the game shows nobody's VP.
      return this.playerView.game.gameOptions.showVP !== 'none' || this.playerView.game.phase === Phase.END;
    },
    playersInOrder(): Array<PublicPlayerModel> {
      const players = this.players;
      if (this.thisPlayer === undefined) {
        return players;
      }

      let result = [];
      let currentPlayerOffset = 0;
      const currentPlayerIndex = playerIndex(
        this.thisPlayer.color,
        this.players,
      );

      // shift the array by putting the player on focus at the tail
      currentPlayerOffset = currentPlayerIndex + 1;
      result = players
        .slice(currentPlayerOffset)
        .concat(players.slice(0, currentPlayerOffset));
      // return all but the focused user
      return result.slice(0, -1);
    },
  },
  components: {
    PlayerInfo,
    OverviewSettings,
    OtherPlayer,
    MarsBotRow,
  },
  methods: {
    getIsFirstForGen(player: PublicPlayerModel): boolean {
      return playerIndex(player.color, this.players) === 0;
    },
    getActionLabel(player: PublicPlayerModel): ActionLabel {
      if (this.playerView.game.phase === Phase.DRAFTING) {
        if (player.needsToDraft) {
          return 'drafting';
        } else {
          return 'none';
        }
      } else if (this.playerView.game.phase === Phase.RESEARCH) {
        if (player.needsToResearch) {
          return 'researching';
        } else {
          return 'none';
        }
      } else if (this.playerView.game.phase === Phase.SOLAR) {
        // World Government Advisor and Terra briefly enter the Solar phase during the active player's turn.
        // Otherwise this is World Government Terraforming, where activePlayer is stale and the running
        // timer shows who is deciding.
        const activePlayerIsDeciding = this.players.some((p) => p.isActive && p.timer.running);
        if (!activePlayerIsDeciding) {
          return player.timer.running ? 'active' : 'none';
        }
      }
      if (this.playerView.game.passedPlayers.includes(player.color)) {
        return 'passed';
      }
      if (player.isActive) {
        return 'active';
      }
      const notPassedPlayers = this.players.filter(
        (p: PublicPlayerModel) => !this.playerView.game.passedPlayers.includes(p.color),
      );

      const currentPlayerIndex = playerIndex(
        player.color,
        notPassedPlayers,
      );

      if (currentPlayerIndex === -1) {
        return 'none';
      }

      const prevPlayerIndex =
                currentPlayerIndex === 0 ?
                  notPassedPlayers.length - 1 :
                  currentPlayerIndex - 1;
      const isNext = notPassedPlayers[prevPlayerIndex].isActive;

      if (isNext && this.players.length > SHOW_NEXT_LABEL_MIN) {
        return 'next';
      }

      return 'none';
    },
  },
});
</script>
