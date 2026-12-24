import {expect} from 'chai';
import {Overachievement} from '@/server/automa/bonusCards/Overachievement';
import {recordingMarsBot} from '../corps/RecordingMarsBot';

describe('Overachievement', () => {
  for (const run of [
    {generation: 1, claims: true, funds: true, expected: {destroyed: true, calls: ['maybeClaimMilestone']}},
    {generation: 5, claims: false, funds: true, expected: {destroyed: false, calls: ['maybeClaimMilestone', 'gainMc(5)']}},
    {generation: 6, claims: true, funds: true, expected: {destroyed: true, calls: ['maybeClaimMilestone']}},
    {generation: 6, claims: false, funds: true, expected: {destroyed: true, calls: ['maybeClaimMilestone', 'maybeFundAward']}},
    {generation: 6, claims: false, funds: false, expected: {destroyed: false, calls: ['maybeClaimMilestone', 'maybeFundAward', 'gainMc(5)']}},
  ] as const) {
    it('claims a milestone, or funds an award from generation 6, or gains 5 M€: ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot({
        maybeClaimMilestone: () => {
          calls.push('maybeClaimMilestone');
          return run.claims;
        },
        maybeFundAward: () => {
          calls.push('maybeFundAward');
          return run.funds;
        },
      });
      marsBot.game.generation = run.generation;

      const destroyed = new Overachievement().resolve(marsBot);

      expect(destroyed).eq(run.expected.destroyed);
      expect(calls).deep.eq(run.expected.calls);
    });
  }
});
