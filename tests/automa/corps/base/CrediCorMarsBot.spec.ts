import {expect} from 'chai';
import {CrediCorMarsBot} from '@/server/automa/corps/base/CrediCorMarsBot';
import {CardName} from '@/common/cards/CardName';
import {newProjectCard} from '@/server/createCard';
import {recordingMarsBot} from '../RecordingMarsBot';

describe('CrediCorMarsBot', () => {
  for (const run of [
    {cardName: CardName.MAGNETIC_FIELD_GENERATORS, cost: 20, expected: ['gainMc(4)']},
    {cardName: CardName.ARTIFICIAL_LAKE, cost: 15, expected: []},
  ]) {
    it('gains 4 M€ for a card that costs 20 or more, ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();

      new CrediCorMarsBot().onProjectCardResolved(marsBot, newProjectCard(run.cardName)!);

      expect(calls).deep.eq(run.expected);
    });
  }
});
