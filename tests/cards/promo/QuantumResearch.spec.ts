import {expect} from 'chai';
import {Tag} from '../../../src/common/cards/Tag';
import {cast} from '../../../src/common/utils/utils';
import {InventorsGuild} from '../../../src/server/cards/base/InventorsGuild';
import {Research} from '../../../src/server/cards/base/Research';
import {Polyphemos} from '../../../src/server/cards/colonies/Polyphemos';
import {QuantumResearch} from '../../../src/server/cards/promo/QuantumResearch';
import {TerralabsResearch} from '../../../src/server/cards/turmoil/TerralabsResearch';
import {Game} from '../../../src/server/Game';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {TestPlayer} from '../../TestPlayer';
import {churn, runAllActions, testGame} from '../../TestingUtils';

describe('QuantumResearch', () => {
  let card: QuantumResearch;
  let player: TestPlayer;

  beforeEach(() => {
    card = new QuantumResearch();
    [/* game */, player] = testGame(2);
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

  const purchaseCases = [
    {corporation: undefined, price: 2},
    {corporation: TerralabsResearch, price: 0},
    {corporation: Polyphemos, price: 4},
  ];

  for (const {corporation: Corporation, price} of purchaseCases) {
    describe(Corporation?.name ?? 'default pricing', () => {
      let inventorsGuild: InventorsGuild;

      beforeEach(() => {
        if (Corporation !== undefined) {
          player.playCorporationCard(new Corporation());
        }
        inventorsGuild = new InventorsGuild();
        player.playedCards.push(new Research(), inventorsGuild);
        player.playCard(card);
      });

      it(`buys Research-phase cards for ${price} M€ each`, () => {
        player.megaCredits = price * 2;
        player.runResearchPhase();
        runAllActions(player.game);
        const offer = cast(player.popWaitingFor(), SelectCard);
        const selected = offer.cards.slice(0, 2);

        expect(offer.config.max).to.eq(price === 0 ? offer.cards.length : 2);
        offer.process({type: 'card', cards: selected.map((card) => card.name)});
        runAllActions(player.game);

        expect(player.cardsInHand).to.deep.eq(selected);
        expect(player.megaCredits).to.eq(0);
      });

      it(`buys an Inventors' Guild card for ${price} M€`, () => {
        player.megaCredits = price;
        const offer = cast(churn(inventorsGuild.action(player), player), SelectCard);
        const selected = offer.cards[0];

        expect(offer.config.max).to.eq(1);
        offer.process({type: 'card', cards: [selected.name]});
        runAllActions(player.game);

        expect(player.cardsInHand).to.deep.eq([selected]);
        expect(player.megaCredits).to.eq(0);
      });

      it('preserves the discount after save and reload', () => {
        const restoredGame = Game.deserialize(player.game.serialize());
        const restoredPlayer = restoredGame.getPlayerById(player.id);

        expect(restoredPlayer.playedCards.get(card.name)).to.be.instanceOf(QuantumResearch);
        expect(restoredPlayer.cardCost).to.eq(price);
      });
    });
  }
});
