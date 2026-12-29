import {shallowMount} from '@vue/test-utils';
import {expect} from 'chai';
import {globalConfig} from '../getLocalVue';
import {fakePublicPlayerModel, fakeVictoryPointsBreakdown} from '../testHelpers';
import {Difficulty} from '@/common/automa/AutomaTypes';
import MarsBotPanel from '@/client/components/automa/MarsBotPanel.vue';
import {MarsBotModel, MarsBotTrackModel} from '@/common/models/MarsBotModel';
import {VictoryPointsBreakdown} from '@/common/game/VictoryPointsBreakdown';
import {Tag} from '@/common/cards/Tag';

function mount(layout: MarsBotTrackModel['layout'], victoryPoints: Partial<VictoryPointsBreakdown> = {}, showVp = true) {
  const player = fakePublicPlayerModel({victoryPointsBreakdown: fakeVictoryPointsBreakdown(victoryPoints)});
  const marsBot: MarsBotModel = {
    difficulty: Difficulty.NORMAL,
    tracks: [{tags: [Tag.SCIENCE], position: 2, layout}],
    actionDeckSize: 0,
    bonusDeckSize: 0,
    instantWin: false,
  };
  return shallowMount(MarsBotPanel, {...globalConfig, props: {player, marsBot, showVp}});
}

describe('MarsBotPanel', () => {
  it('fills the track up to its position and marks the action squares', () => {
    // JSON turns the layout's empty squares into null.
    const wrapper = mount(JSON.parse(JSON.stringify([undefined, undefined, undefined, 'ocean'])));

    expect(wrapper.findAll('.marsbot-square').map((square) => square.classes().slice(1))).deep.eq([
      ['filled'],
      ['filled'],
      ['has-action'],
    ]);
  });

  for (const run of [
    {action: 'ocean', expected: {className: 'marsbot-action-icon--ocean', text: '', count: []}},
    {action: 'tag_space', expected: {className: 'tag-space', text: '', count: []}},
    {action: 'milestone', expected: {className: 'marsbot-action-icon--milestone', text: 'M', count: []}},
    {action: 'tr3', expected: {className: 'marsbot-action-icon--tr', text: '', count: ['3']}},
    {action: 'temperature2', expected: {className: 'marsbot-action-icon--temperature', text: '', count: ['2']}},
  ] as const) {
    it('draws the action ' + JSON.stringify(run), () => {
      const wrapper = mount([undefined, run.action]);

      const icon = wrapper.find('.marsbot-action-icon');
      expect(icon.classes()).includes(run.expected.className);
      expect(icon.text()).eq(run.expected.text);
      expect(wrapper.findAll('.marsbot-action-count').map((count) => count.text())).deep.eq(run.expected.count);
    });
  }

  it('describes each square in its tooltip', () => {
    const wrapper = mount([undefined, 'tag_space', 'tr3', 'ocean', undefined]);

    expect(wrapper.findAll('.marsbot-square').map((square) => square.attributes('title')))
      .deep.eq(['Advance space track', 'Raise TR +3', 'Place ocean', 'Position 4']);
  });

  it('lists the sources that score VP', () => {
    const detailsCards = [{cardName: 'Neural Instance', victoryPoint: 3}, {cardName: 'M€ to VP', victoryPoint: 4}];
    const wrapper = mount(undefined, {terraformRating: 20, awards: 5, detailsCards});

    expect(wrapper.findAll('.marsbot-vp-source').map((source) => source.text())).deep.eq(['TR 20', 'Awards 5', 'Neural Instance 3', 'M€ to VP 4']);
  });

  it('leaves out the VP sources when VP is hidden', () => {
    const wrapper = mount(undefined, {terraformRating: 20}, false);

    expect(wrapper.find('.marsbot-vp-sources').exists()).is.false;
  });
});
