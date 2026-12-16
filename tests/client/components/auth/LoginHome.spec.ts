import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import LoginHome from '@/client/components/auth/LoginHome.vue';

describe('LoginHome', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = () => Promise.resolve({ok: false, statusText: 'stubbed'} as Response);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  function mount(discordClientId: string) {
    return shallowMount(LoginHome, {
      ...globalConfig,
      data() {
        return {discordClientId};
      },
    });
  }

  it('mounts without errors', () => {
    const wrapper = mount('');
    expect(wrapper.exists()).to.be.true;
  });

  it('loginUrl is empty when discordClientId is not set', () => {
    const wrapper = mount('');
    expect(wrapper.vm.loginUrl).to.equal('');
  });

  it('loginUrl starts the login on this server when discordClientId is set', () => {
    const wrapper = mount('test-client-id');
    expect(wrapper.vm.loginUrl).to.equal('/auth/discord/start');
  });

  it('loginUrl passes along the page to return to', () => {
    window.history.replaceState(null, '', '/login?redirect=' + encodeURIComponent('/player?id=p123'));
    try {
      const wrapper = mount('test-client-id');
      expect(wrapper.vm.loginUrl).to.equal('/auth/discord/start?redirect=%2Fplayer%3Fid%3Dp123');
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });
});
