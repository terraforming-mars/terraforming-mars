import {mount} from '@vue/test-utils';
import {expect} from 'chai';
import {Component} from 'vue';
import {globalConfig} from './getLocalVue';
import {fakeGameModel, fakePlayerViewModel} from './testHelpers';
import SelectPlayer from '@/client/components/SelectPlayer.vue';
import SelectDelegate from '@/client/components/SelectDelegate.vue';
import PlayerInputTitle from '@/client/components/PlayerInputTitle.vue';
import {LogMessageDataType} from '@/common/logs/LogMessageDataType';
import {MarsBotModel} from '@/common/models/MarsBotModel';

describe('MarsBot as a player choice', () => {
  const marsBot = {name: 'MarsBot', color: 'bronze'} as MarsBotModel;
  const playerView = fakePlayerViewModel({game: fakeGameModel({marsBot})});
  const input = {title: '', buttonLabel: 'Save', players: ['bronze']};

  for (const run of [
    {
      name: 'names MarsBot in SelectPlayer',
      component: SelectPlayer,
      props: {playerView, playerinput: {...input, type: 'player'}, onsave: () => {}},
      expected: {text: 'MarsBot', checked: [true]},
    },
    {
      name: 'names MarsBot in SelectDelegate',
      component: SelectDelegate,
      props: {playerView, playerinput: {...input, type: 'delegate'}, onsave: () => {}},
      expected: {text: 'MarsBot', checked: [true]},
    },
    {
      name: 'names MarsBot in PlayerInputTitle',
      component: PlayerInputTitle,
      props: {playerView, title: {message: '${0}', data: [{type: LogMessageDataType.PLAYER, value: 'bronze'}]}},
      expected: {text: 'MarsBot', checked: []},
    },
    {
      name: 'throws on an unknown color',
      component: PlayerInputTitle,
      props: {playerView, title: {message: '${0}', data: [{type: LogMessageDataType.PLAYER, value: 'pink'}]}},
      expected: undefined,
    },
  ]) {
    it(run.name, () => {
      const render = () => mount(run.component as Component, {...globalConfig, props: run.props as Record<string, unknown>});
      if (run.expected === undefined) {
        expect(render).to.throw('object is undefined');
        return;
      }
      const wrapper = render();

      expect(wrapper.text()).eq(run.expected.text);
      expect(wrapper.findAll('input').map((radio) => (radio.element as HTMLInputElement).checked)).deep.eq(run.expected.checked);
    });
  }
});
