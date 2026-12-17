import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import GoogleLogo from '@/client/components/auth/GoogleLogo.vue';

describe('GoogleLogo', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(GoogleLogo, {
      ...globalConfig,
    });
    expect(wrapper.exists()).to.be.true;
  });
});
