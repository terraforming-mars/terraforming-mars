<template>
  <div class="my-games">
    <h1>My games</h1>
    <div v-if="loaded && games.length === 0">You have no games yet.</div>
    <table v-if="games.length > 0" class="my-games-table">
      <thead>
        <tr>
          <th></th>
          <th>Game</th>
          <th>Other players</th>
          <th>Generation</th>
          <th>Started</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="game in games" :key="game.gameId + game.playerId">
          <td><span v-if="game.yourTurn" class="my-games-your-turn" title="Your turn">▶</span></td>
          <td><a :href="playerUrl(game)">{{ game.gameId }}</a></td>
          <td>{{ game.otherPlayers.join(', ') }}</td>
          <td>{{ game.finished ? 'Finished' : game.generation }}</td>
          <td>{{ new Date(game.createdTimeMillis).toLocaleDateString() }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {paths} from '@/common/app/paths';
import {statusCode} from '@/common/http/statusCode';
import {MyGame, MyGamesResponse} from '@/common/app/MyGamesResponse';

type Data = {
  games: ReadonlyArray<MyGame>;
  /** True once `api/me/games` has answered. */
  loaded: boolean;
};

export default defineComponent({
  name: 'MyGames',
  data(): Data {
    return {
      games: [],
      loaded: false,
    };
  },
  async mounted() {
    try {
      const resp = await fetch('/' + paths.API_ME_GAMES);
      if (resp.status === statusCode.unauthorized) {
        window.location.replace(`/${paths.LOGIN}?redirect=${encodeURIComponent('/' + paths.ME_GAMES)}`);
        return;
      }
      if (!resp.ok) {
        console.error('Unexpected server response: ' + resp.statusText);
        return;
      }
      const data: MyGamesResponse = await resp.json();
      this.games = data.games;
      this.loaded = true;
    } catch (err) {
      console.error(err);
    }
  },
  methods: {
    playerUrl(game: MyGame): string {
      return `/${paths.PLAYER}?id=${encodeURIComponent(game.playerId)}`;
    },
  },
});
</script>

<style scoped>
.my-games {
  padding: 20px;
}
.my-games-table td,
.my-games-table th {
  padding: 4px 12px;
  text-align: left;
}
.my-games-your-turn {
  color: #4caf50;
}
</style>
