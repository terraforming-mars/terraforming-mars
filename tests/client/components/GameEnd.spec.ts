import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GameEnd from '@/client/components/GameEnd.vue';
import VictoryPointChart from '@/client/components/gameend/VictoryPointChart.vue';
import {fakeGameModel, fakePlayerViewModel, fakeVictoryPointsBreakdown} from './testHelpers';
import {MarsBotModel} from '@/common/models/MarsBotModel';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';

function mountAutomaGame(vp: Partial<VictoryPointsBreakdown>, overrides?: Partial<MarsBotModel>) {
  const marsBot: MarsBotModel = {
    name: 'MarsBot',
    color: 'bronze',
    difficulty: 'normal',
    tracks: [],
    terraformRating: 20,
    megacredits: 0,
    actionDeckSize: 0,
    bonusDeckSize: 0,
    vpBreakdown: fakeVictoryPointsBreakdown(vp),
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
      const wrapper = mountAutomaGame({total: run.total}, {instantWin: run.instantWin});
      expect(wrapper.find('.game_end > div').text()).to.eq(run.expected);
      expect(wrapper.find('.game-end-winner-announcement').exists()).is.false;
    });
  }

  it('adds a MarsBot row to the final score', () => {
    const wrapper = mountAutomaGame(
      {terraformRating: 30, milestones: 5, awards: 10, greenery: 4, city: 3, victoryPoints: 6, total: 58},
      {megacredits: 17});

    const row = wrapper.findAll('tbody tr').find((r) => r.find('td').text() === 'MarsBot')!;
    expect(row.findAll('td').map((td) => td.text())).to.deep.eq(['MarsBot', '30', '5', '10', '4', '3', '6', '58', '17', '-']);
  });

  for (const run of [
    {instantWin: false, expected: {row: true, column: true, chartLine: true}},
    {instantWin: true, expected: {row: false, column: false, chartLine: false}},
  ] as const) {
    it('shows no MarsBot score after its win at the generation limit, ' + JSON.stringify(run), () => {
      const wrapper = mountAutomaGame({total: 30}, {instantWin: run.instantWin, vpByGeneration: [21, 25]});

      expect({
        row: wrapper.find('tbody').findAll('tr').some((row) => row.find('td').text() === 'MarsBot'), // the score table comes first
        column: wrapper.findAll('.game-end-player').some((title) => title.text() === 'MarsBot'),
        chartLine: wrapper.findComponent(VictoryPointChart).props('datasets').some((dataset) => dataset.label === 'MarsBot'),
      }).deep.eq(run.expected);
    });
  }

  it('adds a MarsBot column with its VP sources', () => {
    const wrapper = mountAutomaGame({
      detailsCards: [{cardName: 'Neural Instance', victoryPoint: 2}, {cardName: 'M€ to VP', victoryPoint: 3}],
      detailsMilestones: [{victoryPoint: 5, message: 'Claimed ${0} milestone', messageArgs: ['Mayor']}],
      detailsAwards: [{victoryPoint: 5, message: '${0} place for ${1} award (funded by ${2})', messageArgs: ['1st', 'Banker', 'blue']}],
    }, {mcPerVP: 8});

    const column = wrapper.findAll('.game-end-column').find((c) => c.find('.game-end-player').exists() && c.find('.game-end-player').text() === 'MarsBot')!;
    const rows = column.findAll('.game-end-column-row').map((row) => row.findAll('div').map((div) => div.text()).join(' '));
    expect(rows).to.deep.eq([
      '2 Neural Instance',
      '3 M€ to VP (8 M€/VP)',
      ' ',
      '5 Claimed Mayor milestone',
      '5 1st place for Banker award (funded by blue)',
    ]);
  });
});
