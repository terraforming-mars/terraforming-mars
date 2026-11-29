import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '@tests/client/components/getLocalVue';
import PlayerInputTitle from '@/client/components/PlayerInputTitle.vue';
import {fakePlayerViewModel} from '@tests/client/components/testHelpers';

describe('PlayerInputTitle', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlayerInputTitle, {
      ...globalConfig,
      props: {
        title: 'foo',
        playerView: fakePlayerViewModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });
});
