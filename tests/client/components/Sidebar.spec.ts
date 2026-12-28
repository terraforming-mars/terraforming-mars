import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import Sidebar from '@/client/components/Sidebar.vue';
import {fakeGameOptionsModel} from './testHelpers';
import {useFakeLocalStorage} from './FakeLocalStorage';

describe('Sidebar', () => {
  useFakeLocalStorage();

  it('mounts without errors', () => {
    const wrapper = shallowMount(Sidebar, {
      ...globalConfig,
      props: {
        gameMode: 'multiplayer',
        gameOptions: fakeGameOptionsModel(),
        actingPlayer: true,
        playerColor: 'blue',
        generation: 1,
        coloniesCount: 0,
        temperature: -30,
        oxygen: 0,
        oceans: 0,
        venus: 0,
        moonData: {habitatRate: 0, miningRate: 0, logisticRate: 0, spaces: []},
        turmoil: undefined,
        lastSoloGeneration: 14,
        deckSize: 100,
        discardPileSize: 0,
        otherDeckSizes: {corporations: {drawPile: 0, discardPile: 0}, preludes: undefined, ceos: undefined, globalEvents: undefined},
      },
    });
    expect(wrapper.exists()).to.be.true;
  });
});
