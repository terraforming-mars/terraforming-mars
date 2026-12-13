import {expect} from 'chai';
import {InventrixMarsBot} from '@/server/automa/corps/base/InventrixMarsBot';
import {CardName} from '@/common/cards/CardName';
import {newProjectCard} from '@/server/createCard';
import {recordingMarsBot} from '../RecordingMarsBot';

describe('InventrixMarsBot', () => {
  // The Setup box (rulebook B p.1). With Venus Next the bonus deck's Lobbyists is B15
  it('removes Lobbyists at setup', () => {
    const {marsBot, calls} = recordingMarsBot();

    new InventrixMarsBot().setup(marsBot);

    expect(calls).deep.eq(['removeBonusCard(Lobbyists)', 'removeBonusCard(Lobbyists (Venus))']);
  });

  for (const run of [
    {cardName: CardName.ARTIFICIAL_LAKE, requirements: 'with', expected: ['gainMc(2)']},
    {cardName: CardName.MAGNETIC_FIELD_GENERATORS, requirements: 'without', expected: []},
  ]) {
    it('gains 2 M€ for a card with requirements, ' + JSON.stringify(run), () => {
      const {marsBot, calls} = recordingMarsBot();

      new InventrixMarsBot().onProjectCardResolved(marsBot, newProjectCard(run.cardName)!);

      expect(calls).deep.eq(run.expected);
    });
  }
});
