import {expect} from 'chai';
import {testGame} from '../../TestGame';
import {churn} from '../../TestingUtils';
import {TestPlayer} from '../../TestPlayer';
import {AncientShipyards} from '../../../src/server/cards/moon/AncientShipyards';

describe('AncientShipyards', () => {
  let player: TestPlayer;
  let player2: TestPlayer;
  let player3: TestPlayer;
  let card: AncientShipyards;

  beforeEach(() => {
    [/* game */, player, player2, player3] = testGame(3, {expansions: {moon: true}});
    card = new AncientShipyards();
  });

  it('can play', () => {
    player.cardsInHand = [card];
    player.titanium = 2;
    player.megaCredits = card.cost;
    expect(player.getPlayableCards()).does.not.include(card);
    player.titanium = 3;
    expect(player.getPlayableCards()).does.include(card);
  });

  it('play', () => {
    player.titanium = 3;
    expect(player.production.steel).eq(0);

    card.play(player);

    expect(player.titanium).eq(0);
  });

  it('Can act when an opponent has fewer than 2 M€', () => {
    player2.megaCredits = 2;
    player3.megaCredits = 1;
    expect(card.canAct()).is.true;
  });

  it('act', () => {
    expect(card.resourceCount).eq(0);
    player.megaCredits = 0;
    player2.megaCredits = 10;
    player3.megaCredits = 7;

    expect(churn(card.action(player), player)).is.undefined;

    expect(player.megaCredits).eq(4);
    expect(player2.megaCredits).eq(8);
    expect(player3.megaCredits).eq(5);
    expect(card.resourceCount).eq(1);
  });

  it('act solo', () => {
    [/* game */, player] = testGame(1, {expansions: {moon: true}});

    expect(card.resourceCount).eq(0);
    player.megaCredits = 10;

    expect(churn(card.action(player), player)).is.undefined;

    expect(player.megaCredits).eq(12);
    expect(card.resourceCount).eq(1);
  });

  it('victory points', () => {
    expect(card.getVictoryPoints(player)).eq(0);
    card.resourceCount = 1;
    expect(card.getVictoryPoints(player)).eq(-1);
    card.resourceCount = 2;
    expect(card.getVictoryPoints(player)).eq(-2);
    card.resourceCount = 3;
    expect(card.getVictoryPoints(player)).eq(-3);
  });

  it('act, opponent has fewer than 2 M€', () => {
    player.megaCredits = 0;
    player2.megaCredits = 10;
    player3.megaCredits = 1;

    expect(churn(card.action(player), player)).is.undefined;

    expect(player.megaCredits).eq(3);
    expect(player2.megaCredits).eq(8);
    expect(player3.megaCredits).eq(0);
    expect(card.resourceCount).eq(1);
  });
});

