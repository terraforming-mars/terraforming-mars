import {expect} from 'chai';
import {AlliedResearch} from '@/server/cards/community/AlliedResearch';
import {IGame} from '@/server/IGame';
import {Birds} from '@/server/cards/base/Birds';
import {Algae} from '@/server/cards/base/Algae';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';

describe('AlliedResearch', () => {
  let card: AlliedResearch;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new AlliedResearch();
    [game, player] = testGame(1);
  });

  it('Can act with an empty hand', () => {
    expect(card.canAct()).is.true;
  });

  it('action', () => {
    const birds = new Birds();
    const algae = new Algae();
    player.cardsInHand.push(birds, algae);

    card.action(player);

    expect(player.megaCredits).to.eq(2);
    expect(player.cardsInHand).has.lengthOf(4);
    expect(player.cardsInHand).does.not.include(birds);
    expect(player.cardsInHand).does.not.include(algae);
    expect(game.projectDeck.discardPile).includes.members([birds, algae]);
  });
});
