import {expect} from 'chai';
import {NewMarsResearchFacility} from '@/server/cards/community/NewMarsResearchFacility';
import {IGame} from '@/server/IGame';
import {SelectCard} from '@/server/inputs/SelectCard';
import {IProjectCard} from '@/server/cards/IProjectCard';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('NewMarsResearchFacility', () => {
  let card: NewMarsResearchFacility;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new NewMarsResearchFacility();
    [game, player] = testGame(1);
  });

  it('play', () => {
    const selectCard = cast(card.play(player), SelectCard<IProjectCard>);

    expect(selectCard.cards).has.lengthOf(6);

    const kept = selectCard.cards.slice(0, 2);
    const discarded = selectCard.cards.slice(2);
    selectCard.cb(kept);

    expect(player.cardsInHand).has.members(kept);
    expect(game.projectDeck.discardPile).includes.members(discarded);
    expect(player.megaCredits).to.eq(12);
  });

  it('play, keep everything', () => {
    const selectCard = cast(card.play(player), SelectCard<IProjectCard>);
    selectCard.cb(selectCard.cards);

    expect(player.cardsInHand).has.lengthOf(6);
    expect(player.megaCredits).to.eq(0);
  });
});
