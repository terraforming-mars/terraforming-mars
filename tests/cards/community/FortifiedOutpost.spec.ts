import {expect} from 'chai';
import {FortifiedOutpost} from '@/server/cards/community/FortifiedOutpost';
import {IGame} from '@/server/IGame';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';
import {EmptyBoard} from '../../testing/EmptyBoard';
import {assertPlaceCity, assertPlaceGreenery} from '@tests/assertions';

describe('FortifiedOutpost', () => {
  let card: FortifiedOutpost;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new FortifiedOutpost();
    [game, player] = testGame(1);
    game.board = EmptyBoard.newInstance();
  });

  it('Cannot play', () => {
    player.megaCredits = 9;

    expect(card.canPlay(player)).is.false;
  });

  it('play', () => {
    player.megaCredits = 10;

    expect(card.canPlay(player)).is.true;

    card.play(player);
    runAllActions(game);

    assertPlaceCity(player, player.popWaitingFor());
    runAllActions(game);
    assertPlaceGreenery(player, player.popWaitingFor());
    runAllActions(game);
    expect(player.megaCredits).to.eq(0);
    expect(game.board.getCities()).has.lengthOf(1);
    expect(game.board.getGreeneries()).has.lengthOf(1);
    expect(game.getOxygenLevel()).to.eq(1);
  });
});
