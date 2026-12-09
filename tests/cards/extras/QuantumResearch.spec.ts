import {expect} from 'chai';
import {CardName} from '../../../src/common/cards/CardName';
import {Tag} from '../../../src/common/cards/Tag';
import {cast, toName} from '../../../src/common/utils/utils';
import {InventorsGuild} from '../../../src/server/cards/base/InventorsGuild';
import {Research} from '../../../src/server/cards/base/Research';
import {QuantumResearch} from '../../../src/server/cards/extras/QuantumResearch';
import {newCorporationCard, newProjectCard} from '../../../src/server/createCard';
import {Game} from '../../../src/server/Game';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('QuantumResearch', () => {
  let card: QuantumResearch;
  let player: TestPlayer;

  beforeEach(() => {
    card = new QuantumResearch();
    [, player] = testGame(2);
  });

  for (const run of [
    {playedCards: [CardName.RESEARCH], expected: false},
    {playedCards: [CardName.RESEARCH, CardName.INVENTORS_GUILD], expected: true},
  ]) {
    it('requires three science tags ' + JSON.stringify(run), () => {
      player.playedCards.push(...run.playedCards.map((name) => newProjectCard(name)!));

      expect(card.canPlay(player)).eq(run.expected);
    });
  }

  it('has a wild tag and scores one VP', () => {
    expect(card.tags).deep.eq([Tag.WILD]);
    expect(card.getVictoryPoints(player)).eq(1);
  });

  for (const run of [
    {cardCost: 3, expected: 2},
    {cardCost: 0, expected: 0},
  ]) {
    it('reduces the card purchase price to a minimum of zero ' + JSON.stringify(run), () => {
      player.cardCost = run.cardCost;

      card.play(player);

      expect(player.cardCost).eq(run.expected);
    });
  }

  const purchaseRuns = [
    {corporation: null, expected: 2},
    {corporation: CardName.TERRALABS_RESEARCH, expected: 0},
    {corporation: CardName.POLYPHEMOS, expected: 4},
  ];

  function playQuantumResearch(corporation: CardName | null): InventorsGuild {
    if (corporation !== null) {
      player.playCorporationCard(newCorporationCard(corporation)!);
    }
    const inventorsGuild = new InventorsGuild();
    player.playedCards.push(new Research(), inventorsGuild);
    player.playCard(card);
    return inventorsGuild;
  }

  for (const run of purchaseRuns) {
    it('buys cards at the reduced price during research ' + JSON.stringify(run), () => {
      playQuantumResearch(run.corporation);
      player.megaCredits = run.expected * 2;
      player.runResearchPhase();
      runAllActions(player.game);
      const offer = cast(player.getWaitingFor(), SelectCard);
      const selected = offer.cards.slice(0, 2).map(toName);

      expect(offer.config.max).eq(run.expected === 0 ? offer.cards.length : 2);
      player.process({type: 'card', cards: selected});
      runAllActions(player.game);

      expect(player.cardsInHand.map(toName)).deep.eq(selected);
      expect(player.megaCredits).eq(0);
    });
  }

  for (const run of purchaseRuns) {
    it("buys an Inventors' Guild card at the reduced price " + JSON.stringify(run), () => {
      const inventorsGuild = playQuantumResearch(run.corporation);
      player.megaCredits = run.expected;
      player.defer(inventorsGuild.action(player));
      runAllActions(player.game);
      const offer = cast(player.getWaitingFor(), SelectCard);
      const selected = offer.cards[0].name;

      expect(offer.config.max).eq(1);
      player.process({type: 'card', cards: [selected]});
      runAllActions(player.game);

      expect(player.cardsInHand.map(toName)).deep.eq([selected]);
      expect(player.megaCredits).eq(0);
    });
  }

  for (const run of purchaseRuns) {
    it('preserves the reduced price after save and reload ' + JSON.stringify(run), () => {
      playQuantumResearch(run.corporation);
      const restoredGame = Game.deserialize(player.game.serialize());
      const restoredPlayer = restoredGame.getPlayerById(player.id);

      expect(restoredPlayer.playedCards.get(CardName.QUANTUM_RESEARCH)).to.be.instanceOf(QuantumResearch);
      expect(restoredPlayer.cardCost).eq(run.expected);
    });
  }
});
