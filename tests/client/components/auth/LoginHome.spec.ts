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

  it('hides the Google button when Google is not a login provider', () => {
    const wrapper = mount(['discord']);
    expect(wrapper.find('.login-home-button--google').exists()).is.false;
  });

  it('shows the Google button when Google is a login provider', () => {
    const wrapper = mount(['google']);
    expect(wrapper.find('.login-home-button--google').exists()).is.true;
  });

  for (const run of [
    {provider: 'discord', expected: '/auth/discord/start'},
    {provider: 'google', expected: '/auth/google/start'},
  ] as const) {
    it('loginUrl starts the login on this server ' + JSON.stringify(run), () => {
      const wrapper = mount([run.provider]);
      expect(wrapper.vm.loginUrl(run.provider)).to.equal(run.expected);
    });
  }

  it('loginUrl passes along the page to return to', () => {
    window.history.replaceState(null, '', '/login?redirect=' + encodeURIComponent('/player?id=p123'));
    try {
      const wrapper = mount(['discord']);
      expect(wrapper.vm.loginUrl('discord')).to.equal('/auth/discord/start?redirect=%2Fplayer%3Fid%3Dp123');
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

  for (const run of [
    {user: {name: 'Alice', hasAccount: true}, expected: true},
    {user: {name: 'Alice', hasAccount: false}, expected: false},
    {user: undefined, expected: false},
  ] as const) {
    it('links to My games when the user has an account ' + JSON.stringify(run), () => {
      const wrapper = shallowMount(LoginHome, {
        ...globalConfig,
        data() {
          return {user: run.user, loaded: true};
        },
      });
      const link = wrapper.find('a.login-home-button--my-games');
      expect(link.exists()).eq(run.expected);
      if (run.expected) {
        expect(link.attributes('href')).eq('/me/games');
      }
    });
  }
});
