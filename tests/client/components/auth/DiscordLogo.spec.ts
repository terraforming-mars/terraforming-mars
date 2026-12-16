import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import DiscordLogo from '@/client/components/auth/DiscordLogo.vue';

describe('DiscordLogo', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(DiscordLogo, {
      ...globalConfig,
    });
    expect(wrapper.exists()).to.be.true;
  });
});
