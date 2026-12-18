<template>
  <div class="my-account">
    <h1>My account</h1>
    <table v-if="account !== undefined" class="my-account-table">
      <tbody>
        <tr><th>Name</th><td>{{ account.displayName }}</td></tr>
        <tr><th>Login</th><td>{{ providerName }}</td></tr>
        <tr><th>Member since</th><td>{{ new Date(account.createdTimeMillis).toLocaleDateString() }}</td></tr>
      </tbody>
    </table>
    <div class="my-account-links">
      <a :href="myGamesURL">My games</a>
      <a :href="logoutURL">Log out</a>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {paths} from '@/common/app/paths';
import {statusCode} from '@/common/http/statusCode';
import {MeResponse} from '@/common/app/MeResponse';

type Data = {
  account: MeResponse | undefined;
};

export default defineComponent({
  name: 'MyAccount',
  data(): Data {
    return {
      account: undefined,
    };
  },
  async mounted() {
    try {
      const resp = await fetch('/' + paths.API_ME);
      if (resp.status === statusCode.unauthorized) {
        window.location.replace(`/${paths.LOGIN}?redirect=${encodeURIComponent('/' + paths.ME)}`);
        return;
      }
      if (!resp.ok) {
        console.error('Unexpected server response: ' + resp.statusText);
        return;
      }
      this.account = await resp.json();
    } catch (err) {
      console.error(err);
    }
  },
  computed: {
    providerName(): string {
      switch (this.account?.provider) {
      case 'discord': return 'Discord';
      case 'google': return 'Google';
      default: return '';
      }
    },
    myGamesURL(): string {
      return '/' + paths.ME_GAMES;
    },
    logoutURL(): string {
      return '/' + paths.API_LOGOUT;
    },
  },
});
</script>

<style scoped>
.my-account {
  padding: 20px;
}
.my-account-table th,
.my-account-table td {
  padding: 4px 12px;
  text-align: left;
}
.my-account-links a {
  margin-right: 16px;
}
</style>
