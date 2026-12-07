import {expect} from 'chai';
import {Tag} from '../../../src/common/cards/Tag';
import {InventorsGuild} from '../../../src/server/cards/base/InventorsGuild';
import {Research} from '../../../src/server/cards/base/Research';
import {QuantumResearch} from '../../../src/server/cards/promo/QuantumResearch';
import {TestPlayer} from '../../TestPlayer';
import {testGame} from '../../TestingUtils';

describe('QuantumResearch', () => {
  let card: QuantumResearch;
  let player: TestPlayer;

  beforeEach(() => {
    card = new QuantumResearch();
    [/* game */, player] = testGame(1);
  });

  it('requires three science tags', () => {
    player.playedCards.push(new Research());
    expect(card.canPlay(player)).is.false;

    player.playedCards.push(new InventorsGuild());
    expect(card.canPlay(player)).is.true;
  });

  it('has a wild tag and scores one VP', () => {
    expect(card.tags).to.deep.eq([Tag.WILD]);
    expect(card.getVictoryPoints(player)).to.eq(1);
  });

  it('reduces the price of buying a card by one M€', () => {
    card.play(player);
    expect(player.cardCost).to.eq(2);
  });

  it('keeps the purchase price at zero if cards are already free', () => {
    player.cardCost = 0;
    card.play(player);
    expect(player.cardCost).to.eq(0);
  });
});
