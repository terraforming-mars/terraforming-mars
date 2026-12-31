import {flushPromises, shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import StartScreen from '@/client/components/StartScreen.vue';

describe('StartScreen', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = () => Promise.resolve({ok: false, statusText: 'stubbed'} as Response);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('mounts without errors', () => {
    const wrapper = shallowMount(StartScreen, {
      ...globalConfig,
    });
    expect(wrapper.exists()).to.be.true;
  });

  for (const run of [
    {requireLoginEnabled: true, loginProviders: ['discord'], user: undefined, expected: {text: 'Log in', href: '/login'}},
    {requireLoginEnabled: true, loginProviders: ['discord'], user: {name: 'Alice', hasAccount: true}, expected: {text: 'Logged in as\u00a0Alice', href: '/me'}},
    {requireLoginEnabled: true, loginProviders: ['discord'], user: {name: 'Alice', hasAccount: false}, expected: {text: 'Logged in as\u00a0Alice', href: '/login'}},
    {requireLoginEnabled: true, loginProviders: [], user: undefined, expected: undefined},
    {requireLoginEnabled: false, loginProviders: ['discord'], user: {name: 'Alice', hasAccount: true}, expected: undefined},
  ] as const) {
    it('login link ' + JSON.stringify(run), async () => {
      const {expected, ...profile} = run;
      global.fetch = () => Promise.resolve(new Response(JSON.stringify({success: true, ...profile})));

      const wrapper = shallowMount(StartScreen, {
        ...globalConfig,
      });
      await flushPromises();

      const link = wrapper.find('.start-screen-login');
      expect(link.exists()).eq(expected !== undefined);
      if (expected !== undefined) {
        expect(link.text()).eq(expected.text);
        expect(link.attributes('href')).eq(expected.href);
      }
    });
  }
});
