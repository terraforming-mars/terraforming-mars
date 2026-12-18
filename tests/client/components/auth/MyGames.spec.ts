import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import MyGames from '@/client/components/auth/MyGames.vue';

describe('MyGames', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
    global.fetch = () => Promise.resolve({ok: false, statusText: 'stubbed'} as Response);
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('mounts without errors', () => {
    const wrapper = shallowMount(MyGames, {...globalConfig});
    expect(wrapper.exists()).to.be.true;
  });
});
