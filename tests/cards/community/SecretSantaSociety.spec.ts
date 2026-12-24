import {expect} from 'chai';
import {SecretSantaSociety} from '@/server/cards/community/SecretSantaSociety';
import {IGame} from '@/server/IGame';
import {OrOptions} from '@/server/inputs/OrOptions';
import {SelectCard} from '@/server/inputs/SelectCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {fakeCard, runAllActions} from '../../TestingUtils';

describe('SecretSantaSociety', () => {
  let card: SecretSantaSociety;
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new SecretSantaSociety();
    [game, player, player2] = testGame(2);
    player.playedCards.push(card);
  });

  it('Adds a resource when there is nothing to spend', () => {
    expect(card.canAct()).is.true;

    expect(card.action(player)).is.undefined;
    expect(card.resourceCount).to.eq(1);
  });

  it('Adds a resource with an empty hand', () => {
    card.resourceCount = 1;

    expect(card.action(player)).is.undefined;
    expect(card.resourceCount).to.eq(2);
  });

  it('Spends a resource', () => {
    card.resourceCount = 1;
    const discarded = fakeCard();
    player.cardsInHand.push(discarded, fakeCard());

    const orOptions = cast(card.action(player), OrOptions);
    orOptions.options[1].cb(undefined);
    runAllActions(game);

    const selectCard = cast(player.popWaitingFor(), SelectCard<IProjectCard>);
    selectCard.cb([discarded]);
    runAllActions(game);

    expect(card.resourceCount).to.eq(0);
    expect(player.cardsInHand).has.lengthOf(4);
    expect(player.cardsInHand).does.not.include(discarded);
    expect(player2.cardsInHand).has.lengthOf(1);
  });
});
