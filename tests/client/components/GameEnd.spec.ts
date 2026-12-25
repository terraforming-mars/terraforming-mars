import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GameEnd from '@/client/components/GameEnd.vue';
import VictoryPointChart from '@/client/components/gameend/VictoryPointChart.vue';
import {fakeGameModel, fakePlayerViewModel, fakeVictoryPointsBreakdown} from './testHelpers';
import {MarsBotModel} from '@/common/models/MarsBotModel';

function mountAutomaGame(total: number, overrides?: Partial<MarsBotModel>) {
  const marsBot: MarsBotModel = {
    name: 'MarsBot',
    color: 'bronze',
    difficulty: 'normal',
    tracks: [],
    terraformRating: 20,
    megacredits: 0,
    actionDeckSize: 0,
    bonusDeckSize: 0,
    vpBreakdown: fakeVictoryPointsBreakdown({total}),
    instantWin: false,
    globalParameterSteps: {'temperature': 2, 'oxygen': 0, 'oceans': 1, 'venus': 0, 'moon-habitat': 0, 'moon-mining': 0, 'moon-logistic': 0},
    vpByGeneration: [],
    ...overrides,
  };
  return shallowMount(GameEnd, {
    ...globalConfig,
    props: {
      participant: fakePlayerViewModel({game: fakeGameModel({marsBot})}),
    },
  });
}

describe('GameEnd', () => {
  it('mounts without errors', () => {
    const wrapper = shallowMount(GameEnd, {
      ...globalConfig,
      props: {
        participant: fakePlayerViewModel(),
      },
    });
    expect(wrapper.exists()).to.be.true;
  });

  // The human scores 20.
  for (const run of [
    {total: 15, instantWin: false, expected: 'You beat MarsBot! (20 vs 15)'},
    {total: 20, instantWin: false, expected: 'MarsBot wins! (20 vs 20)Tie goes to MarsBot!'},
    {total: 25, instantWin: false, expected: 'MarsBot wins! (25 vs 20)'},
    {total: 15, instantWin: true, expected: 'MarsBot wins! (Generation 1 reached)'},
  ] as const) {
    it('announces the winner against MarsBot ' + JSON.stringify(run), () => {
      const wrapper = mountAutomaGame(run.total, {instantWin: run.instantWin});
      expect(wrapper.find('.game_end > div').text()).to.eq(run.expected);
      expect(wrapper.find('.game-end-winner-announcement').exists()).is.false;
    });
  }

  for (const run of [
    {instantWin: false, expected: {row: true, column: true, chartLine: true}},
    {instantWin: true, expected: {row: false, column: false, chartLine: false}},
  ] as const) {
    it('shows no MarsBot score after its win at the generation limit, ' + JSON.stringify(run), () => {
      const wrapper = mountAutomaGame(30, {instantWin: run.instantWin, vpByGeneration: [21, 25]});

      expect({
        row: wrapper.find('tbody').findAll('tr').some((row) => row.find('td').text() === 'MarsBot'), // the score table comes first
        column: wrapper.findAll('.game-end-player').some((title) => title.text() === 'MarsBot'),
        chartLine: wrapper.findComponent(VictoryPointChart).props('datasets').some((dataset) => dataset.label === 'MarsBot'),
      }).deep.eq(run.expected);
    });
  }
});
