import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import LoginHome from '@/client/components/auth/LoginHome.vue';
import {LoginProvider} from '@/common/app/LoginProvider';

describe('LoginHome', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = () => Promise.resolve({ok: false, statusText: 'stubbed'} as Response);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  function mount(loginProviders: ReadonlyArray<LoginProvider>, loaded = true) {
    return shallowMount(LoginHome, {
      ...globalConfig,
      data() {
        return {loginProviders, loaded};
      },
    });
  }

  it('mounts without errors', () => {
    const wrapper = mount([]);
    expect(wrapper.exists()).to.be.true;
  });

  it('hides the Discord button when Discord is not a login provider', () => {
    const wrapper = mount([]);
    expect(wrapper.find('.login-home-button--discord').exists()).is.false;
  });

  it('shows the Discord button when Discord is a login provider', () => {
    const wrapper = mount(['discord']);
    expect(wrapper.find('.login-home-button--discord').exists()).is.true;
  });

  it('loginUrl starts the login on this server', () => {
    const wrapper = mount(['discord']);
    expect(wrapper.vm.loginUrl).to.equal('/auth/discord/start');
  });

  it('loginUrl passes along the page to return to', () => {
    window.history.replaceState(null, '', '/login?redirect=' + encodeURIComponent('/player?id=p123'));
    try {
      const wrapper = mount(['discord']);
      expect(wrapper.vm.loginUrl).to.equal('/auth/discord/start?redirect=%2Fplayer%3Fid%3Dp123');
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });

  for (const run of [
    {loginProviders: [], loaded: true, expected: true},
    {loginProviders: [], loaded: false, expected: false},
    {loginProviders: ['discord'], loaded: true, expected: false},
  ] as const) {
    it('says when login is unavailable ' + JSON.stringify(run), () => {
      const wrapper = mount(run.loginProviders, run.loaded);
      expect(wrapper.find('.login-home-unavailable').exists()).eq(run.expected);
    });
  }
});
