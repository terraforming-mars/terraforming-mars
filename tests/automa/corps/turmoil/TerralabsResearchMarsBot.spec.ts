import {expect} from 'chai';
import {TerralabsResearchMarsBot} from '@/server/automa/corps/turmoil/TerralabsResearchMarsBot';
import {recordingMarsBot} from '../RecordingMarsBot';

describe('TerralabsResearchMarsBot', () => {
  it('setup takes 8 TR off MarsBot', () => {
    const {marsBot, calls} = recordingMarsBot();

    new TerralabsResearchMarsBot().setup(marsBot);

    expect(calls).deep.eq(['raiseTR(-8)']);
  });

  for (const run of [
    {generation: 8, expected: 1},
    {generation: 9, expected: 2},
  ]) {
    it('draws cards to the action deck ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();
      marsBot.game.generation = run.generation;

      new TerralabsResearchMarsBot().beforeActionPhase(marsBot);

      expect(calls).deep.eq([`drawProjectCardsToActionDeck(${run.expected})`]);
    });
  }
});
