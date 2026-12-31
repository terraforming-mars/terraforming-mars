<template>
  <div class="login-home">
    <div class="login-home-panel">
      <div class="login-home-title">TERRAFORMING MARS</div>
      <div class="login-home-warning">
        <div class="login-home-warning-title">⚠ <span v-i18n>Experimental</span> ⚠</div>
        <div v-i18n>Logging in is purely experimental. It may change or stop working at any time, and your account may be lost.</div>
      </div>
      <template v-if="user !== undefined">
        <div class="login-home-user">You are <strong>{{ user.name }}</strong></div>
        <a v-if="user.hasAccount" class="login-home-button login-home-button--my-games" :href="myGamesURL">My games</a>
        <a class="login-home-button login-home-button--logout" :href="logoutURL">Log out</a>
      </template>
      <template v-else>
        <a v-if="loginProviders.includes('discord')" class="login-home-button login-home-button--discord" :href="loginUrl('discord')">
          <DiscordLogo class="login-home-discord-logo" />
          Login with Discord
        </a>
        <a v-if="loginProviders.includes('google')" class="login-home-button login-home-button--google" :href="loginUrl('google')">
          <GoogleLogo class="login-home-google-logo" />
          Login with Google
        </a>
        <div v-if="loaded && loginProviders.length === 0" class="login-home-unavailable">Login isn't available on this server.</div>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {paths} from '@/common/app/paths';
import {ProfileResponse, ProfileUser} from '@/common/app/ProfileResponse';
import {LoginProvider} from '@/common/app/LoginProvider';
import DiscordLogo from '@/client/components/auth/DiscordLogo.vue';
import GoogleLogo from '@/client/components/auth/GoogleLogo.vue';

const START_PATHS: Readonly<Record<LoginProvider, string>> = {
  discord: paths.AUTH_DISCORD_START,
  google: paths.AUTH_GOOGLE_START,
};

type Data = {
  user: ProfileUser | undefined;
  loginProviders: ReadonlyArray<LoginProvider>;
  /** True once `api/profile` has answered, or failed. */
  loaded: boolean;
};

export default defineComponent({
  name: 'LoginHome',
  components: {
    DiscordLogo,
    GoogleLogo,
  },
  data(): Data {
    return {
      user: undefined,
      loginProviders: [],
      loaded: false,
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
      .then((data: ProfileResponse | null) => {
        if (data?.user?.hasAccount) {
          window.location.replace('/' + paths.ME);
          return;
        }
        this.user = data?.user;
        this.loginProviders = data?.loginProviders ?? [];
      })
      .catch((err) => {
        alert('Error getting session profile data');
        console.error(err);
      })
      .finally(() => {
        this.loaded = true;
      });
  },
  computed: {
    logoutURL(): string {
      return paths.API_LOGOUT;
    },
    myGamesURL(): string {
      return '/' + paths.ME_GAMES;
    },
  },
  methods: {
    /** The URL that starts a login with `provider`, and returns to the page in this page's `redirect` parameter. */
    loginUrl(provider: LoginProvider): string {
      const start = '/' + START_PATHS[provider];
      const redirect = new URLSearchParams(window.location.search).get('redirect');
      if (redirect === null) {
        return start;
      } else {
        return start + '?redirect=' + encodeURIComponent(redirect);
      }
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

.login-home-user,
.login-home-unavailable {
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

.login-home-button--google {
  background: white;
  box-shadow: inset 0 0 0 1px #747775;

  &,
  &:hover,
  &:visited,
  &:active,
  &:focus {
    color: #1f1f1f;
  }
}

.login-home-button--logout {
  background: #444;
}

.login-home-warning {
  padding: 16px;
  border: 3px solid #ffb300;
  border-radius: 8px;
  background: rgba(255, 179, 0, 0.15);
  color: #fff;
  font-size: 18px;
  line-height: 1.4;
  text-align: center;
}

.login-home-warning-title {
  margin-bottom: 8px;
  color: #ffb300;
  font-size: 26px;
  font-weight: bold;
  text-transform: uppercase;
}

.login-home-button--my-games {
  background: #2e7d32;
}

.login-home-discord-logo {
  width: 28px;
  height: 28px;
}

.login-home-google-logo {
  width: 24px;
  height: 24px;
}
</style>
