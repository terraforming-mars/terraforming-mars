import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import PlayerSetupView from '@/client/components/PlayerSetupView.vue';
import Card from '@/client/components/card/Card.vue';
import {CardName} from '@/common/cards/CardName';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';
import {fakeGameModel, fakeGameOptionsModel, fakePlayerViewModel} from './testHelpers';

describe('PlayerSetupView', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(PlayerSetupView, {
      ...globalConfig,
      props: {
        playerView: fakePlayerViewModel(),
        tileView: 'show',
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  it('shows Delta Project in the setup summary without Prelude', () => {
    const wrapper = shallowMount(PlayerSetupView, {
      ...globalConfig,
      props: {
        playerView: fakePlayerViewModel({
          game: fakeGameModel({
            gameOptions: fakeGameOptionsModel({expansions: {...DEFAULT_EXPANSIONS, deltaProject: true, prelude: false}}),
          }),
          pickedCorporationCard: [{name: CardName.HELION}],
          preludeCardsInHand: [{name: CardName.DELTA_PROJECT}],
        }),
        tileView: 'show',
      },
    });

    expect(wrapper.findAllComponents(Card).map((card) => card.props('card').name))
      .deep.eq([CardName.HELION, CardName.DELTA_PROJECT]);
  });
});
