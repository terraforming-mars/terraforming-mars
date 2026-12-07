import {IGame} from '../../../src/server/IGame';
import {forceGenerationEnd} from '../../TestingUtils';
import {expect} from 'chai';
import {TestPlayer} from '../../TestPlayer';
import {testGame} from '../../TestGame';
import {SyndicatePirateRaids} from '../../../src/server/cards/moon/SyndicatePirateRaids';

describe('SyndicatePirateRaids', () => {
  let player: TestPlayer;
  let otherPlayer: TestPlayer;
  let game: IGame;
  let card: SyndicatePirateRaids;

  beforeEach(() => {
    [game, player, otherPlayer] = testGame(2, {expansions: {colonies: true}});
    card = new SyndicatePirateRaids();
  });

  // This belongs in colonies tests.
  it('Everyone retrieves fleets', () => {
    game.colonies[0].trade(player);
    game.colonies[1].trade(otherPlayer);

    expect(player.colonies.usedTradeFleets).eq(1);
    expect(otherPlayer.colonies.usedTradeFleets).eq(1);

    expect(game.colonies[0].visitors).deep.eq([player.id]);
    expect(game.colonies[1].visitors).deep.eq([otherPlayer.id]);

    forceGenerationEnd(game);

    expect(player.colonies.usedTradeFleets).eq(0);
    expect(otherPlayer.colonies.usedTradeFleets).eq(0);

    expect(game.colonies[0].visitors).is.empty;
    expect(game.colonies[1].visitors).is.empty;
  });

  it('Pirate raider brings fleets home, but not other player', () => {
    game.colonies[0].trade(player);
    game.colonies[1].trade(otherPlayer);

    expect(player.colonies.usedTradeFleets).eq(1);
    expect(otherPlayer.colonies.usedTradeFleets).eq(1);

    expect(game.colonies[0].visitors).deep.eq([player.id]);
    expect(game.colonies[1].visitors).deep.eq([otherPlayer.id]);

    card.play(player);

    forceGenerationEnd(game);

    expect(player.colonies.usedTradeFleets).eq(0);
    expect(otherPlayer.colonies.usedTradeFleets).eq(1);

    expect(game.colonies[0].visitors).is.empty;
    expect(game.colonies[1].visitors).deep.eq([otherPlayer.id]);
  });

  it('But next generation, fleets go home', () => {
    game.colonies[0].trade(player);
    game.colonies[1].trade(otherPlayer);

    expect(player.colonies.usedTradeFleets).eq(1);
    expect(otherPlayer.colonies.usedTradeFleets).eq(1);

    expect(game.colonies[0].visitors).deep.eq([player.id]);
    expect(game.colonies[1].visitors).deep.eq([otherPlayer.id]);

    card.play(player);

    forceGenerationEnd(game);

    expect(player.colonies.usedTradeFleets).eq(0);
    expect(otherPlayer.colonies.usedTradeFleets).eq(1);

    expect(game.colonies[0].visitors).is.empty;
    expect(game.colonies[1].visitors).deep.eq([otherPlayer.id]);

    forceGenerationEnd(game);

    expect(player.colonies.usedTradeFleets).eq(0);
    expect(otherPlayer.colonies.usedTradeFleets).eq(0);

    expect(game.colonies[0].visitors).is.empty;
    expect(game.colonies[1].visitors).is.empty;
  });

  it('Only the pirate raider leaves a shared colony tile', () => {
    game.colonies[0].trade(otherPlayer);
    game.colonies[0].trade(player, {selfishTrade: true});
    expect(game.colonies[0].visitors).deep.eq([otherPlayer.id, player.id]);

    card.play(player);
    forceGenerationEnd(game);

    expect(game.colonies[0].visitors).deep.eq([otherPlayer.id]);
  });
});

