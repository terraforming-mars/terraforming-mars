import {expect} from 'chai';
import {SoilEnrichment} from '../../../src/server/cards/promo/SoilEnrichment';
import {cast} from '@/common/utils/utils';
import {TestPlayer} from '../../TestPlayer';
import {testGame} from '../../TestGame';
import {runAllActions} from '../../TestingUtils';
import {Payment} from '@/common/inputs/Payment';
import {GHGProducingBacteria} from '../../../src/server/cards/base/GHGProducingBacteria';
import {SearchForLife} from '../../../src/server/cards/base/SearchForLife';
import {Tardigrades} from '../../../src/server/cards/base/Tardigrades';
import {Psychrophiles} from '../../../src/server/cards/prelude/Psychrophiles';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {NitriteReducingBacteria} from '../../../src/server/cards/base/NitriteReducingBacteria';

describe('SoilEnrichment', () => {
  let card: SoilEnrichment;
  let player: TestPlayer;

  beforeEach(() => {
    card = new SoilEnrichment();
    [/* game*/, player] = testGame(2);
  });

  const canPlayRuns = [
    {ghgResources: 0, searchForLifeResources: 0, expected: false},
    {ghgResources: 0, searchForLifeResources: 1, expected: false},
    {ghgResources: 1, searchForLifeResources: 0, expected: true},
  ] as const;
  for (const run of canPlayRuns) {
    it('canplay ' + JSON.stringify(run), () => {
      const ghgProducingBacteria = new GHGProducingBacteria();
      const searchForLife = new SearchForLife();
      ghgProducingBacteria.resourceCount = run.ghgResources;
      searchForLife.resourceCount = run.searchForLifeResources;
      player.playedCards.push(ghgProducingBacteria, searchForLife);

      expect(card.canPlay(player)).eq(run.expected);
    });
  }

  it('play', () => {
    const ghgProducingBacteria = new GHGProducingBacteria();
    const tardigrades = new Tardigrades();
    const nitriteReducingBacteria = new NitriteReducingBacteria();
    ghgProducingBacteria.resourceCount = 1;
    tardigrades.resourceCount = 1;
    nitriteReducingBacteria.resourceCount = 0;
    player.playedCards.push(ghgProducingBacteria, tardigrades, nitriteReducingBacteria);

    player.plants = 0;
    expect(card.canPlay(player)).is.true;

    const selectCard = cast(card.play(player), SelectCard);
    expect(selectCard.cards).to.have.members([ghgProducingBacteria, tardigrades]);
    selectCard.cb([tardigrades]);

    expect(tardigrades.resourceCount).eq(0);
    expect(player.plants).eq(5);
  });

  it('play with only one eligible card', () => {
    const ghgProducingBacteria = new GHGProducingBacteria();
    ghgProducingBacteria.resourceCount = 1;
    player.playedCards.push(ghgProducingBacteria);

    player.plants = 0;
    expect(card.canPlay(player)).is.true;

    const result = card.play(player);
    expect(result).to.be.undefined;

    expect(ghgProducingBacteria.resourceCount).eq(0);
    expect(player.plants).eq(5);
  });

  for (const run of [
    {microbes: 1, megaCredits: 4, expected: false},
    {microbes: 1, megaCredits: 6, expected: true},
    {microbes: 2, megaCredits: 4, expected: true},
  ] as const) {
    it('the last microbe on Psychrophiles does not pay for the card ' + JSON.stringify(run), () => {
      const psychrophiles = new Psychrophiles();
      psychrophiles.resourceCount = run.microbes;
      player.playedCards.push(psychrophiles);
      player.megaCredits = run.megaCredits;

      expect(player.canPlay(card)).eq(run.expected);
    });
  }

  it('Cannot pay for the card with the last microbe on Psychrophiles', () => {
    const psychrophiles = new Psychrophiles();
    psychrophiles.resourceCount = 1;
    player.playedCards.push(psychrophiles);
    player.megaCredits = 6;

    expect(player.canPlay(card)).is.true;
    expect(() => player.checkPaymentAndPlayCard(card, Payment.of({megacredits: 4, microbes: 1})))
      .to.throw('Cannot spend all microbes to play Soil Enrichment');
    expect(psychrophiles.resourceCount).eq(1);
    expect(player.megaCredits).eq(6);

    player.checkPaymentAndPlayCard(card, Payment.of({megacredits: 6}));
    runAllActions(player.game);

    expect(psychrophiles.resourceCount).eq(0);
    expect(player.megaCredits).eq(0);
    expect(player.plants).eq(5);
  });
});
