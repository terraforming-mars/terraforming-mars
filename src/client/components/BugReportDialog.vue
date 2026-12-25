<template>
  <dialog ref="dialog" class="bug-dialog">
    <p class="center"><span v-i18n>Copy the text below and then paste it in</span><br>
      <a :href="newIssueUrl" target="_blank" v-i18n>a GitHub issue</a>
      <span v-i18n>or the</span> <a href="https://discord.com/channels/737945098695999559/742721510376210583" target="_blank" v-i18n>#bug-reports Discord channel</a>
    </p>
    <textarea ref="textarea" readonly rows="6" cols="50" v-model="message"></textarea>
    <div class="dialog-menu centered-content">
      <div>
        <button class="btn btn-lg btn-primary" @click="copyTextArea" v-i18n>Copy to Clipboard</button>
        <div :class="{ center: true, invisible: !showCopied }" v-i18n>Copied!</div>
      </div>
      <form method="dialog">
        <button class="btn btn-lg" v-i18n>Close</button>
      </form>
    </div>
  </dialog>
</template>

<script lang="ts">
import {defineComponent} from 'vue';
import {showModal, windowHasHTMLDialogElement} from '@/client/components/HTMLDialogElementCompatibility';
import raw_settings from '@/genfiles/settings.json';
import {vueRoot} from '@/client/components/vueRoot';
import {PlayerViewModel} from '@/common/models/PlayerModel';
import {SpectatorId} from '@/common/Types';
import {getPreferences} from '../utils/PreferencesManager';

import dialogPolyfill from 'dialog-polyfill';


function browser(): string {
  // Taken from https://stackoverflow.com/questions/5916900/how-can-you-detect-the-version-of-a-browser
  const ua= navigator.userAgent;
  let match = ua.match(/(opera|chrome|safari|firefox|msie|trident(?=\/))\/?\s*(\d+)/i) || [];
  if (/trident/i.test(match[1])) {
    const temp = /\brv[ :]+(\d+)/g.exec(ua) || [];
    return 'IE '+(temp[1] || '');
  }
  if (match[1]=== 'Chrome') {
    const temp = ua.match(/\b(OPR|Edge)\/(\d+)/);
    if (temp !== null) {
      return temp.slice(1).join(' ').replace('OPR', 'Opera');
    }
  }
  match = match[2] ? [match[1], match[2]] : [navigator.appName, navigator.appVersion, '-?'];
  const temp = ua.match(/version\/(\d+)/i);
  if (temp !== null) {
    match.splice(1, 1, temp[1]);
  }
  return match.join(' ');
}

/*
 * Describes the operating system and its version, as reported by the user agent.
 *
 * Browsers freeze some of these values, e.g. Windows 11 reports itself as Windows NT 10.0, and macOS as 10.15.7.
 */
function os(): string {
  const ua = navigator.userAgent;
  const windowsVersions: Record<string, string> = {
    '10.0': '10/11',
    '6.3': '8.1',
    '6.2': '8',
    '6.1': '7',
  };
  const windows = ua.match(/Windows NT (\d+\.\d+)/);
  if (windows) {
    return 'Windows ' + (windowsVersions[windows[1]] ?? 'NT ' + windows[1]);
  }
  const android = ua.match(/Android ([\d.]+)/);
  if (android) {
    return 'Android ' + android[1];
  }
  // Must precede macOS, since iOS user agents also contain "like Mac OS X".
  const ios = ua.match(/(?:iPhone|iPad|iPod).*? OS (\d+(?:_\d+)*)/);
  if (ios) {
    return 'iOS ' + ios[1].replace(/_/g, '.');
  }
  const mac = ua.match(/Mac OS X (\d+(?:[_.]\d+)*)/);
  if (mac) {
    return 'macOS ' + mac[1].replace(/_/g, '.');
  }
  const chromeOS = ua.match(/CrOS \S+ ([\d.]+)/);
  if (chromeOS !== null) {
    return 'ChromeOS ' + chromeOS[1];
  }
  if (/Linux/.test(ua)) {
    return 'Linux';
  }
  return navigator.platform || 'Unknown';
}

type Refs = {
  dialog: HTMLDialogElement;
  textarea: HTMLTextAreaElement;
};

export default defineComponent({
  name: 'BugReportDialog',
  data() {
    return {
      message: '',
      showCopied: false,
    };
  },
  computed: {
    typedRefs(): Refs {
      return this.$refs as unknown as Refs;
    },
    newIssueUrl(): string {
      return raw_settings.repositoryUrl + '/issues/new?template=from-heroku.md';
    },
  },
  methods: {
    show() {
      showModal(this.typedRefs.dialog);
    },
    copyTextArea() {
      this.typedRefs.textarea.select();
      navigator.clipboard.writeText(this.typedRefs.textarea.value);
      this.showCopied = true;
    },
    url(playerView: PlayerViewModel | undefined) {
      const url = new URL(window.location.href);
      const spectatorId: SpectatorId | undefined = playerView?.game.spectatorId;
      if (spectatorId && url.pathname === '/player' && url.searchParams.has('id')) {
        url.searchParams.set('id', spectatorId);
        url.pathname = '/spectator';
      }
      return url;
    },
    setMessage() {
      const playerView = vueRoot(this).playerView;
      const content: Record<string, unknown> = {
        url: this.url(playerView),
      };
      if (playerView !== undefined) {
        Object.assign(
          content,
          {
            color: playerView.thisPlayer.color,
            expansions: Object.entries(playerView.game.gameOptions.expansions)
              .filter(([_k, v]) => v === true)
              .map(([k, _v]) => k)
              .join(', '),
            step: playerView.game.step,
          });
      }
      if (playerView?.game?.turmoil) {
        content['party'] = playerView.game.turmoil.ruling ?? 'None';
      }
      Object.assign(content,
        {
          version: raw_settings.head,
          builtAt: raw_settings.builtAt,
          browser: browser(),
          os: os(),
          language: getPreferences().lang,
          experimental_ui: getPreferences().experimental_ui,
        });
      this.message = JSON.stringify(content, null, 2);
    },
  },
  mounted() {
    if (!windowHasHTMLDialogElement()) {
      dialogPolyfill.registerDialog(this.typedRefs.dialog);
    }
    this.setMessage();
  },
});
</script>
