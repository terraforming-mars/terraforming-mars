import {expect} from 'chai';
import {AccumulatedKnowledge} from '@/server/cards/community/AccumulatedKnowledge';
import {IGame} from '@/server/IGame';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('AccumulatedKnowledge', () => {
  let card: AccumulatedKnowledge;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new AccumulatedKnowledge();
    [game, player] = testGame(1);
  });

  it('play, discard and draw', () => {
    card.play(player);
    runAllActions(game);

    expect(player.cardsInHand).has.lengthOf(4);

    const orOptions = cast(player.popWaitingFor(), OrOptions);
    const selectCard = cast(orOptions.options[0], SelectCard<IProjectCard>);
    const discarded = player.cardsInHand[0];
    selectCard.cb([discarded]);

    expect(player.cardsInHand).has.lengthOf(4);
    expect(player.cardsInHand).does.not.include(discarded);
  });

  it('play, do nothing', () => {
    card.play(player);
    runAllActions(game);

    const orOptions = cast(player.popWaitingFor(), OrOptions);
    const before = [...player.cardsInHand];
    orOptions.options[1].cb();

    expect(player.cardsInHand).deep.eq(before);
  });
});
