import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from './getLocalVue';
import GameEnd from '@/client/components/GameEnd.vue';
import VictoryPointChart from '@/client/components/gameend/VictoryPointChart.vue';
import {fakeGameModel, fakePlayerViewModel, fakePublicPlayerModel, fakeVictoryPointsBreakdown} from './testHelpers';
import {Difficulty} from '@/common/automa/AutomaTypes';

function mountAutomaGame(total: number, instantWin: boolean, victoryPointsByGeneration: Array<number> = []) {
  const marsBotPlayer = fakePublicPlayerModel({
    name: 'MarsBot',
    color: 'bronze',
    megacredits: 0,
    victoryPointsBreakdown: fakeVictoryPointsBreakdown({total}),
    victoryPointsByGeneration,
    globalParameterSteps: {'temperature': 2, 'oceans': 1},
    marsBot: {difficulty: Difficulty.NORMAL, tracks: [], actionDeckSize: 0, bonusDeckSize: 0, instantWin},
  });
  const participant = fakePlayerViewModel({game: fakeGameModel({mode: 'automa'})});
  participant.players[0].megacredits = 10;
  participant.players.push(marsBotPlayer);
  return shallowMount(GameEnd, {
    ...globalConfig,
    props: {
      participant,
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
      const wrapper = mountAutomaGame(run.total, run.instantWin);
      expect(wrapper.find('.game_end > div').text()).to.eq(run.expected);
      expect(wrapper.find('.game-end-winner-announcement').exists()).is.false;
    });
  }

  for (const run of [
    {instantWin: false, expected: {row: true, column: true, chartLine: true}},
    {instantWin: true, expected: {row: false, column: false, chartLine: false}},
  ] as const) {
    it('shows no MarsBot score after its win at the generation limit, ' + JSON.stringify(run), () => {
      const wrapper = mountAutomaGame(30, run.instantWin, [21, 25]);

      expect({
        row: wrapper.find('tbody').findAll('tr').some((row) => row.find('td').text() === 'MarsBot'), // the score table comes first
        column: wrapper.findAll('.game-end-player').some((title) => title.text() === 'MarsBot'),
        chartLine: wrapper.findComponent(VictoryPointChart).props('datasets').some((dataset) => dataset.label === 'MarsBot'),
      }).deep.eq(run.expected);
    });
  }

  for (const run of [
    {total: 15, expected: 1},
    {total: 20, expected: 0}, // MarsBot wins ties, even with less M€
    {total: 25, expected: 0},
  ] as const) {
    it('ranks MarsBot with the other players ' + JSON.stringify(run), () => {
      const rows = mountAutomaGame(run.total, false).find('tbody').findAll('tr');

      expect(rows.length).eq(2);
      expect(rows.findIndex((row) => row.find('td').text() === 'MarsBot')).eq(run.expected);
    });
  }
});
