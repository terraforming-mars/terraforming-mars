import {expect} from 'chai';
import {SaturnSystemsMarsBot} from '@/server/automa/corps/base/SaturnSystemsMarsBot';
import {CardName} from '@/common/cards/CardName';
import {newProjectCard} from '@/server/createCard';
import {TRACK, recordingMarsBot} from '../RecordingMarsBot';

describe('SaturnSystemsMarsBot', () => {
  // A Jovian card of either side (rulebook B p.4)
  for (const run of [
    {cardName: CardName.ASTEROID_MINING, expected: [`advanceTrack(${TRACK.event})`]},
    {cardName: CardName.ASTEROID, expected: []},
  ]) {
    it('advances the event track for a Jovian card MarsBot resolves ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();

      new SaturnSystemsMarsBot().onProjectCardResolved(marsBot, newProjectCard(run.cardName)!);

      expect(calls).deep.eq(run.expected);
    });

    it('advances the event track for a Jovian card the player plays ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();

      new SaturnSystemsMarsBot().onHumanCardPlayed(marsBot, newProjectCard(run.cardName)!);

      expect(calls).deep.eq(run.expected);
    });
  }
});
