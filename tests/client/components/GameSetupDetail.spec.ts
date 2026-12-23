import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GameSetupDetail from '@/client/components/GameSetupDetail.vue';
import {fakeGameOptionsModel} from './testHelpers';

describe('GameSetupDetail', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(GameSetupDetail, {
      ...globalConfig,
      props: {
        playerNumber: 2,
        gameOptions: fakeGameOptionsModel(),
        lastSoloGeneration: 14,
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows the removed negative events for Turmoil without Venus', () => {
    const gameOptions = fakeGameOptionsModel();
    gameOptions.expansions.venus = false;
    gameOptions.expansions.turmoil = true;
    gameOptions.removeNegativeGlobalEvents = true;
    const wrapper = shallowMount(GameSetupDetail, {
      ...globalConfig,
      props: {
        playerNumber: 2,
        gameOptions,
        lastSoloGeneration: 14,
      },
    });
    expect(wrapper.text()).to.include('No negative Turmoil event');
  });
});
