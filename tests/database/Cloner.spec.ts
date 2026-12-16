import {expect} from 'chai';
import {Cloner} from '../../src/server/database/Cloner';
import {Game} from '../../src/server/Game';
import {SeededRandom} from '../../src/common/utils/Random';
import {Player} from '../../src/server/Player';
import {Turmoil} from '../../src/server/turmoil/Turmoil';
import {DELEGATES_PER_PLAYER} from '../../src/common/constants';
import {testGame} from '../TestGame';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';

describe('Cloner', () => {
  it('does not copy seat owners', () => {
    const [game, player] = testGame(1);
    player.user = '111';
    const newPlayer = new Player('new-player1', 'red', false, 0, 'p-new-player1-id');

    const newGame = Cloner.clone('g-new-id', 's-new-id', [newPlayer], newPlayer.id, game.serialize());

    expect(newGame.players[0].user).is.undefined;
  });

  it('solo game preserved', () => {
    const player = new Player('old-player1', 'yellow', true, 9, 'p-old-player1-id');
    const game = Game.newInstance(
      'g-old-game-id', [player], player.id, 'spectatorid', {
        expansions: {...DEFAULT_EXPANSIONS, turmoil: true},
      }, new SeededRandom(-5179823149812374));

    const newPlayer = new Player('new-player1', 'red', false, 3, 'p-new-player1-id');
    const newGame = Cloner.clone('g-new-id', 's-new-id', [newPlayer], newPlayer.id, game.serialize());

    expect(newGame.id).eq('g-new-id');
    expect(newGame.spectatorId).eq('s-new-id');
    expect(game.getPlayerById('p-old-player1-id')).is.not.undefined;
    expect(() => game.getPlayerById('p-new-player1-id')).to.throw();
    expect(() => newGame.getPlayerById('p-old-player1-id')).to.throw();
    expect(newGame.getPlayerById('p-new-player1-id')).is.not.undefined;

    const newPlayerZero = newGame.playersInGenerationOrder[0];
    expect(newPlayerZero.color).eq('red');
    expect(newPlayerZero.beginner).is.true;

    expect(player.terraformRating).eq(23);
    expect(player.handicap).eq(9);

    expect(newPlayerZero.terraformRating).eq(17);
    expect(newPlayerZero.handicap).eq(3);

    expect(player.dealtCorporationCards, 'dealtCorporationCards').deep.eq(newPlayerZero.dealtCorporationCards);
    expect(player.dealtProjectCards, 'dealtProjectCards').deep.eq(newPlayerZero.dealtProjectCards);
    expect(player.dealtPreludeCards, 'dealtPreludeCards').deep.eq(newPlayerZero.dealtPreludeCards);
    expect(player.cardsInHand, 'cardsInHand').deep.eq(newPlayerZero.cardsInHand);
    expect(player.preludeCardsInHand, 'preludeCardsInHand').deep.eq(newPlayerZero.preludeCardsInHand);
    expect(player.playedCards, 'playedCards').deep.eq(newPlayerZero.playedCards);
    expect(player.draftedCards, 'draftedCards').deep.eq(newPlayerZero.draftedCards);

    expect(game.rng.serialize()).to.deep.eq(newGame.rng.serialize());
    expect(game.gameAge).eq(newGame.gameAge);
    expect(game.undoCount).eq(newGame.undoCount);
    expect(game.projectDeck.discardPile, 'discardPile').to.deep.eq(newGame.projectDeck.discardPile);
    expect(game.projectDeck, 'projectDeck').to.deep.eq(newGame.projectDeck);
    expect(game.corporationDeck, 'corporationDeck').to.deep.eq(newGame.corporationDeck);
    expect(game.preludeDeck, 'preludeDeck').to.deep.eq(newGame.preludeDeck);
    expect(game.milestones, 'milestones').to.deep.eq(newGame.milestones);
    expect(game.awards, 'awards').to.deep.eq(newGame.awards);


    // validating two boards across two games as equal is a little tricky because player IDs have changed, so
    // doing a test in this manner instead.
    for (let idx = 0; idx < game.board.spaces.length; idx++) {
      const oldSpace = game.board.spaces[idx];
      const newSpace = newGame.board.spaces[idx];
      if (oldSpace.player !== undefined) {
        expect(oldSpace.player.color, `for idx ${idx}`).eq('neutral');
        expect(newSpace.player!.color, `for idx ${idx}`).eq('neutral');
        // By destroying these spaces (at the end of the test) the spaces can be tested for equality
        // ignoring `space.player`
        oldSpace.player = undefined;
        newSpace.player = undefined;
      } else {
        expect(newSpace.player, `for idx ${idx}`).is.undefined;
      }
    }
    // This test will pass now that space players have been separately verified.
    expect(game.board).to.deep.eq(newGame.board);
  });

  it('automa game keeps MarsBot\'s delegates', () => {
    const player = new Player('old-player1', 'yellow', false, 0, 'p-old-player1-id');
    const game = Game.newInstance(
      'g-old-game-id', [player], player.id, 'spectatorid', {
        automa: true,
        expansions: {...DEFAULT_EXPANSIONS, turmoil: true},
      });

    const newPlayer = new Player('new-player1', 'red', false, 0, 'p-new-player1-id');
    const newGame = Cloner.clone('g-new-id', 's-new-id', [newPlayer], newPlayer.id, game.serialize());

    const botPlayer = newGame.marsBotPlayer!;
    expect(botPlayer.id).eq('p-g-new-id-marsbot');
    expect(Turmoil.getTurmoil(newGame).delegateReserve.get(botPlayer)).eq(DELEGATES_PER_PLAYER);
  });
});
