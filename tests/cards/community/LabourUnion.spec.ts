import {expect} from 'chai';
import {LabourUnion} from '@/server/cards/community/LabourUnion';
import {IGame} from '@/server/IGame';
import {SelectCard} from '@/server/inputs/SelectCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {AquiferStandardProject} from '@/server/cards/base/standardProjects/AquiferStandardProject';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {fakeCard, runAllActions} from '../../TestingUtils';

describe('LabourUnion', () => {
  let card: LabourUnion;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new LabourUnion();
    [game, player] = testGame(1);
    player.playedCards.push(card);
  });

  it('Discounts standard projects', () => {
    const aquifer = new AquiferStandardProject();

    expect(aquifer.getAdjustedCost(player)).to.eq(aquifer.cost - 4);
  });

  it('Discards down to 6 cards in the production phase', () => {
    for (let i = 0; i < 8; i++) {
      player.cardsInHand.push(fakeCard());
    }

    card.onProductionPhase(player);
    runAllActions(game);

    const selectCard = cast(player.popWaitingFor(), SelectCard<IProjectCard>);

    expect(selectCard.config.min).to.eq(2);
    expect(selectCard.config.max).to.eq(2);

    selectCard.cb(selectCard.cards.slice(0, 2));

    expect(player.cardsInHand).has.lengthOf(6);
  });

  it('Keeps a hand of 6 cards', () => {
    for (let i = 0; i < 6; i++) {
      player.cardsInHand.push(fakeCard());
    }

    card.onProductionPhase(player);
    runAllActions(game);

    expect(player.popWaitingFor()).is.undefined;
    expect(player.cardsInHand).has.lengthOf(6);
  });
});
