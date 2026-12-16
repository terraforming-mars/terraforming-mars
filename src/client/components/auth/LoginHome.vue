<template>
  <div class="login-home">
    <div class="login-home-panel">
      <div class="login-home-title">TERRAFORMING MARS</div>
      <template v-if="user !== undefined">
        <div class="login-home-user">You are <strong>{{ user }}</strong></div>
        <a class="login-home-button login-home-button--logout" :href="logoutURL">Log out</a>
      </template>
      <template v-else>
        <a class="login-home-button login-home-button--discord" :href="loginUrl">
          <DiscordLogo class="login-home-discord-logo" />
          Login with Discord
        </a>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import raw_settings from '@/genfiles/settings.json';
import {paths} from '@/common/app/paths';
import DiscordLogo from '@/client/components/auth/DiscordLogo.vue';

type Data = {
  user: string | undefined;
  discordClientId: string;
};

export default defineComponent({
  name: 'LoginHome',
  components: {
    DiscordLogo,
  },
  data(): Data {
    return {
      user: undefined,
      discordClientId: raw_settings.discordClientId,
    };
  },
  mounted() {
    const url = paths.API_PROFILE;
    fetch(url)
      .then((resp) => {
        if (!resp.ok) {
          console.error('Unexpected server response: ' + resp.statusText);
          return null;
        }
        return resp.json();
      })
      .then((data) => {
        if (!data) {
          return;
        }
        try {
          this.user = data._user.userid;
        } catch (e) {
          console.log('Error processing fetch response: ' + e);
        }
      })
      .catch((err) => {
        alert('Error getting session profile data');
        console.error(err);
      });
  },
  computed: {
    loginUrl(): string {
      if (!this.discordClientId) {
        return '';
      }
      const start = '/' + paths.AUTH_DISCORD_START;
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      if (redirect === null) {
        return start;
      } else {
        return start + '?redirect=' + encodeURIComponent(redirect);
      }
    },
    logoutURL(): string {
      return paths.API_LOGOUT;
    },
  },
});
</script>

<style scoped lang="less">
.login-home {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: url(/assets/stars.jpg);
}

.login-home-panel {
  width: 360px;
  padding: 32px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  border-radius: 10px;
  box-shadow: inset 0 0 0 1px #333;
  background: rgba(0, 0, 0, 0.7);
}

.login-home-title {
  font-family: Prototype, sans-serif;
  font-size: 24px;
  letter-spacing: 2px;
  color: #daab63;
  text-shadow: 0 0 2px black, 0 2px 2px black;
}

.login-home-user {
  font-size: 18px;
  color: #eee;
}

.login-home-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 12px 0;
  border-radius: 6px;
  font-size: 18px;
  font-weight: bold;
  color: white;
  text-decoration: none;

  &:hover,
  &:visited,
  &:active,
  &:focus {
    color: white;
    text-decoration: none;
  }

  &:hover {
    filter: brightness(115%);
  }
}

.login-home-button--discord {
  background: #5865f2;
}

.login-home-button--logout {
  background: #444;
}

.login-home-discord-logo {
  width: 28px;
  height: 28px;
}
</style>
