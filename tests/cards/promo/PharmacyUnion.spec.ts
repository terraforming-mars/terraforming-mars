import {MediaGroup} from '../../../src/server/cards/base/MediaGroup';
import {expect} from 'chai';
import {AdvancedEcosystems} from '../../../src/server/cards/base/AdvancedEcosystems';
import {Ants} from '../../../src/server/cards/base/Ants';
import {Fish} from '../../../src/server/cards/base/Fish';
import {LagrangeObservatory} from '../../../src/server/cards/base/LagrangeObservatory';
import {Lichen} from '../../../src/server/cards/base/Lichen';
import {Research} from '../../../src/server/cards/base/Research';
import {SearchForLife} from '../../../src/server/cards/base/SearchForLife';
import {ViralEnhancers} from '../../../src/server/cards/base/ViralEnhancers';
import {PharmacyUnion} from '../../../src/server/cards/promo/PharmacyUnion';
import {Tag} from '../../../src/common/cards/Tag';
import {IGame} from '../../../src/server/IGame';
import {SelectInitialCards} from '../../../src/server/inputs/SelectInitialCards';
import {OrOptions} from '../../../src/server/inputs/OrOptions';
import {TestPlayer} from '../../TestPlayer';
import {Virus} from '../../../src/server/cards/base/Virus';
import {runAllActions, setOxygenLevel, setRulingParty} from '../../TestingUtils';
import {testGame} from '../../TestGame';
import {Leavitt} from '../../../src/server/cards/community/Leavitt';
import {Splice} from '../../../src/server/cards/promo/Splice';
import {Merger} from '../../../src/server/cards/promo/Merger';
import {SelectCard} from '../../../src/server/inputs/SelectCard';
import {ICorporationCard} from '../../../src/server/cards/corporation/ICorporationCard';
import {Decomposers} from '../../../src/server/cards/base/Decomposers';
import {MartianZoo} from '../../../src/server/cards/colonies/MartianZoo';
import {MeatIndustry} from '../../../src/server/cards/promo/MeatIndustry';
import {TopsoilContract} from '../../../src/server/cards/promo/TopsoilContract';
import {GMOContract} from '../../../src/server/cards/turmoil/GMOContract';
import {Tardigrades} from '../../../src/server/cards/base/Tardigrades';
import {SymbioticFungus} from '../../../src/server/cards/base/SymbioticFungus';
import {PartyName} from '../../../src/common/turmoil/PartyName';
import {GHGProducingBacteria} from '../../../src/server/cards/base/GHGProducingBacteria';
import {Payment} from '../../../src/common/inputs/Payment';
import {AdvancedAlloys} from '../../../src/server/cards/base/AdvancedAlloys';
import {BuildColonyStandardProject} from '../../../src/server/cards/colonies/BuildColonyStandardProject';
import {SelectColony} from '../../../src/server/inputs/SelectColony';
import {deserializeCorporationCard, serializeCorporationCard} from '../../../src/server/cards/cardSerialization';
import {AntiGravityTechnology} from '../../../src/server/cards/base/AntiGravityTechnology';
import {cast} from '../../../src/common/utils/utils';
import {CardName} from '@/common/cards/CardName';
import {IndustrialMicrobes} from '@/server/cards/base/IndustrialMicrobes';
import {newCard, newProjectCard} from '@/server/createCard';

describe('PharmacyUnion', () => {
  let pharmacyUnion: PharmacyUnion;
  let player: TestPlayer;
  let player2: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    pharmacyUnion = new PharmacyUnion();
    [game, player, player2] = testGame(2);
  });

  it('Should play', () => {
    [game, player] = testGame(1, {skipInitialCardSelection: false});
    const pi = cast(player.getWaitingFor(), SelectInitialCards);
    pi.options[0].cb([pharmacyUnion]);
    pi.options[1].cb([]);
    pi.cb(undefined);

    expect(pharmacyUnion.resourceCount).to.eq(2);
    // Should not pay for the free Science card
    expect(player.megaCredits).to.eq(46);
    expect(player.cardsInHand).has.lengthOf(1);
    expect(player.cardsInHand[0].tags).includes(Tag.SCIENCE);
  });

  it('Gains diseases and removes MC when ANY player plays microbe cards', () => {
    player.playCorporationCard(pharmacyUnion);
    runAllActions(game);
    player.megaCredits = 8;

    player.playCard(new Ants());
    runAllActions(game); // Add microbe and lose 4 MC
    expect(pharmacyUnion.resourceCount).to.eq(3);
    expect(player.megaCredits).to.eq(4);

    player2.megaCredits = 8;
    player2.playCard(new ViralEnhancers());
    runAllActions(game); // Add microbe and lose 4 MC
    expect(player2.megaCredits).to.eq(8); // should not change
    expect(pharmacyUnion.resourceCount).to.eq(4);
    expect(player.megaCredits).to.eq(0);
  });

  it('Removes diseases and gives TR only when corp owner plays science cards', () => {
    player.playCorporationCard(pharmacyUnion);
    runAllActions(game);
    expect(pharmacyUnion.resourceCount).to.eq(2);

    player.playCard(new SearchForLife());
    expect(game.deferredActions).has.lengthOf(1);
    expect(game.deferredActions.peek()!.execute()).is.undefined;
    game.deferredActions.pop();

    expect(pharmacyUnion.resourceCount).to.eq(1);
    expect(player.terraformRating).to.eq(21);

    player2.playCard(new LagrangeObservatory());
    expect(game.deferredActions).has.lengthOf(0);
    expect(pharmacyUnion.resourceCount).to.eq(1);
    expect(player.terraformRating).to.eq(21);
  });

  it('Works correctly with Research', () => {
    player.playCorporationCard(pharmacyUnion);

    expect(pharmacyUnion.resourceCount).to.eq(2);

    player.playCard(new Research());
    expect(game.deferredActions).has.lengthOf(2);
    expect(game.deferredActions.peek()!.execute()).is.undefined;
    game.deferredActions.pop();
    expect(game.deferredActions.peek()!.execute()).is.undefined;
    game.deferredActions.pop();

    expect(pharmacyUnion.resourceCount).to.eq(0);
    expect(player.terraformRating).to.eq(22);
  });

  it('Can turn card face down once per game to gain 3 TR if no diseases on card', () => {
    player.playCorporationCard(pharmacyUnion);
    pharmacyUnion.resourceCount = 0;

    player.playCard(new SearchForLife());
    expect(game.deferredActions).has.lengthOf(1);
    expect(player.getPlayedEventsCount()).to.eq(0);

    const orOptions = cast(game.deferredActions.peek()!.execute(), OrOptions);
    game.deferredActions.pop();
    orOptions.options[0].cb();

    expect(player.terraformRating).to.eq(23);
    expect(pharmacyUnion.isDisabled).is.true;
    expect(player.getPlayedEventsCount()).to.eq(1); // Counts as a played event

    // Cannot trigger once per game effect a second time
    player.playCard(new AntiGravityTechnology());
    expect(game.deferredActions).has.lengthOf(0);
    expect(player.terraformRating).to.eq(23);
  });

  it('Corporation tags do not count when corporation is disabled', () => {
    player.playCorporationCard(pharmacyUnion);
    expect(player.tags.count(Tag.MICROBE)).to.eq(2);
    const advancedEcosystems = new AdvancedEcosystems();
    player.playedCards.push(new Fish());
    player.playedCards.push(new Lichen());
    expect(advancedEcosystems.canPlay(player)).is.true;

    pharmacyUnion.resourceCount = 0;
    player.playCard(new SearchForLife());

    const orOptions = cast(game.deferredActions.peek()!.execute(), OrOptions);
    orOptions.options[0].cb();
    expect(pharmacyUnion.isDisabled).is.true;
    expect(player.tags.count(Tag.MICROBE)).to.eq(0);
    expect(advancedEcosystems.canPlay(player)).is.not.true;
  });

  it('Edge Case - Let player pick the tag resolution order', () => {
    player.playCorporationCard(pharmacyUnion);
    player.megaCredits = 12;
    // see https://github.com/bafolts/terraforming-mars/issues/1286

    // Another player playing a Science/Microbes card and Pharmacy Union has no resource
    pharmacyUnion.resourceCount = 0;
    player2.playCard(new ViralEnhancers());
    game.deferredActions.runNext(); // Add microbe and lose 4 MC
    expect(pharmacyUnion.resourceCount).to.eq(1);
    expect(player.megaCredits).to.eq(8);
    expect(game.deferredActions).has.lengthOf(0);


    // PU player playing a Science/Microbes card and Pharmacy Union has no resource
    pharmacyUnion.resourceCount = 0;
    player.playCard(new ViralEnhancers());
    expect(game.deferredActions).has.lengthOf(1);

    const orOptions = cast(game.deferredActions.peek()!.execute(), OrOptions);
    orOptions.options[1].cb(); // Add disease then remove it
    expect(pharmacyUnion.resourceCount).to.eq(0);
    expect(player.megaCredits).to.eq(4);

    orOptions.options[0].cb(); // Turn face down then lose 4MC
    expect(pharmacyUnion.isDisabled).is.true;
    expect(pharmacyUnion.resourceCount).to.eq(0);
    expect(player.megaCredits).to.eq(0);
  });

  it('Edge case, lose MC before gaining', () => {
    // See https://github.com/terraforming-mars/terraforming-mars/issues/2191
    player.megaCredits = 0;
    player.playedCards.push(new MediaGroup());
    player.playCard(new Virus());
    runAllActions(game);
    expect(player.megaCredits).eq(3);
  });

  it('serialization test for Pharmacy Union, when false', () => {
    pharmacyUnion.isDisabled = false;
    const serialized = serializeCorporationCard(pharmacyUnion);

    expect(serialized.isDisabled).is.false;

    const reserializedPharmacyUnion = deserializeCorporationCard(serialized);
    expect(reserializedPharmacyUnion.isDisabled).is.false;
  });

  it('serialization test for Pharmacy Union, when true', () => {
    pharmacyUnion.isDisabled = true;
    const serialized = serializeCorporationCard(pharmacyUnion);

    expect(serialized.isDisabled).is.true;

    const reserializedPharmacyUnion = deserializeCorporationCard(serialized);
    expect(reserializedPharmacyUnion.isDisabled).is.true;
  });

  it('Compatible with Leavitt #6349', () => {
    player.playCorporationCard(pharmacyUnion);
    pharmacyUnion.resourceCount = 2;

    const leavitt = new Leavitt();
    leavitt.addColony(player);

    runAllActions(game);

    expect(pharmacyUnion.resourceCount).to.eq(1);
    expect(player.terraformRating).to.eq(21);
  });

  describe('Prioritize effect order', () => {
    it('Compatible with Splice', () => {
      const card = new PharmacyUnion();
      const [/* game */, player, player2] = testGame(2);

      player2.playCorporationCard(new Splice());

      expect(player2.megaCredits).eq(48);

      player.playCorporationCard(card);

      // PU starts with 46, gains 4 from Splice
      expect(player.megaCredits).eq(50);
      // Splice starts with 48, gains 4 from PU
      expect(player2.megaCredits).eq(52);
    });

    it('Merge with Splice', () => {
      const card = new PharmacyUnion();
      const [game, player/* , player2 */] = testGame(2);

      player.playCorporationCard(new Splice());

      // Splice starts with 48
      expect(player.megaCredits).eq(48);

      player.playCard(new Merger());
      runAllActions(game);

      const selectCorp = cast(player.popWaitingFor(), SelectCard<ICorporationCard>);
      selectCorp.cb([card]);
      runAllActions(game);

      //   48      // Splice value
      // - 42 = 6  // Merger cost
      // + 46 = 52 // Pharmacy Union MC
      // +  8 = 60 // Splice rewards.
      // PU costs already taken accounted for. See card for details.
      expect(player.megaCredits).eq(60);
    });
  });

  it('Splice + PU during gameplay', () => {
    const card = new PharmacyUnion();
    const [game, player/* , player2 */] = testGame(2);

    // The test should have Splice first. I think it's not vital, but
    // that's how onCardPlayed actions are resolved.
    player.playedCards.push(new Splice(), card);

    player.megaCredits = 1;
    // Symbiotic Fungus has a microbe tag, and doesn't hold microbes, which simplifies Splice's decision.
    // And is actually the case where Pharmacy Union was not working out.
    player.playCard(new SymbioticFungus());

    // Expect this to be the PU action.
    game.deferredActions.runNext();
    expect(player.megaCredits).eq(0);
    cast(player.popWaitingFor(), undefined);

    game.deferredActions.runNext();
    cast(player.popWaitingFor(), undefined);

    game.deferredActions.runNext();
    cast(player.popWaitingFor(), undefined);

    expect(game.deferredActions).has.length(0);

    expect(player.megaCredits).eq(4);
  });

  it('Loses M€ before Topsoil Contract pays for a microbe added to Decomposers', () => {
    const decomposers = new Decomposers();
    player.playedCards.push(pharmacyUnion, decomposers, new TopsoilContract());
    player.megaCredits = 0;

    player.playCard(new Tardigrades());
    runAllActions(game);

    expect(pharmacyUnion.resourceCount).eq(1);
    expect(decomposers.resourceCount).eq(1);
    expect(player.megaCredits).eq(1);
  });

  it('Loses M€ before Meat Industry pays for an animal added to Martian Zoo', () => {
    const zoo = new MartianZoo();
    player.playedCards.push(pharmacyUnion, zoo, new MeatIndustry());
    player.megaCredits = 0;

    player.playCard(new TopsoilContract());
    runAllActions(game);

    expect(pharmacyUnion.resourceCount).eq(1);
    expect(zoo.resourceCount).eq(1);
    expect(player.megaCredits).eq(2);
  });

  it('Compatible with GMO Contract', () => {
    const card = new PharmacyUnion();
    const [game, player/* , player2 */] = testGame(2, {expansions: {turmoil: true}});

    player.playedCards.push(card);
    player.playedCards.push(new GMOContract());
    player.megaCredits = 2;
    player.playCard(new Tardigrades());

    runAllActions(game);

    // Gained 2MC from GMO which it did not lose because PU went first.
    expect(player.megaCredits).eq(2);
  });

  it('Compatible with Greens policy gp03', () => {
    const card = new PharmacyUnion();
    const [game, player/* , player2 */] = testGame(2, {expansions: {turmoil: true}});

    player.playedCards.push(card);
    setRulingParty(game, PartyName.GREENS, 'gp03');
    player.megaCredits = 2;
    player.playCard(new Tardigrades());

    runAllActions(game);

    // Gained 2MC from gp03 which it did not lose because PU went first.
    expect(player.megaCredits).eq(2);
  });

  it('Pharmacy Union, Splice, Reds, Microbe tag, Science tag #3126', () => {
    const pharmacyUnion = new PharmacyUnion();
    const [game, player, player2] = testGame(2, {expansions: {turmoil: true}});

    player.playedCards.push(pharmacyUnion);
    player.megaCredits = 12;
    pharmacyUnion.resourceCount = 1;

    player2.playedCards.push(new Splice());

    setRulingParty(game, PartyName.REDS);

    const ghgProducingBacteria = new GHGProducingBacteria();
    player.cardsInHand.push(ghgProducingBacteria);
    setOxygenLevel(game, 4); // GHG Producing Bacteria requirement

    // writeFileSync('db/files/game-id.json', JSON.stringify(game.serialize()));

    // Play GHG Producing Bacteria, triggering the effects.
    expect(player.canPlay(ghgProducingBacteria)).is.true;
    expect(ghgProducingBacteria.additionalProjectCosts).deep.eq({redsCost: 3});
    player.playCard(ghgProducingBacteria, Payment.of({megacredits: 8}));
    expect(player.megaCredits).eq(4);

    // Pharmacy Union science tag benefit.
    game.deferredActions.pop()?.execute();
    expect(player.megaCredits).eq(4);
    expect(player.terraformRating).eq(20);

    // Pay for the reds cost and gain TR benefit
    game.deferredActions.pop()?.execute();
    expect(player.megaCredits).eq(1);
    expect(player.terraformRating).eq(21);

    // Plays the microbe tag cost, costs 4MC, player no longer has money
    game.deferredActions.pop()?.execute();
    expect(player.megaCredits).eq(0);

    // Start Splice benefit
    expect(player2.megaCredits).eq(0);
    // Player can put a resource on GHG Producing Bacteria, but instead gets the money.
    const orOptions = cast(game.deferredActions.pop()?.execute(), OrOptions);
    orOptions.options[1].cb();

    // Players gain MC from Splice
    runAllActions(game);
    expect(player2.megaCredits).eq(2);
    expect(player.megaCredits).eq(2);

    // And that's it.
    expect(game.deferredActions).has.length(0);
  });

  it('Reds + Science, #1670', () => {
    const pharmacyUnion = new PharmacyUnion();
    const [game, player/* , player2 */] = testGame(2, {expansions: {turmoil: true}});
    pharmacyUnion.resourceCount = 2;
    player.playedCards.push(pharmacyUnion);

    player.megaCredits = 12;

    const advancedAlloys = new AdvancedAlloys();

    player.megaCredits = 9; // advanced alloys cost.
    expect(player.canPlay(advancedAlloys)).is.true;

    setRulingParty(game, PartyName.REDS);

    expect(player.canPlay(advancedAlloys)).is.false;

    player.megaCredits += 4;

    expect(player.canPlay(advancedAlloys)).is.true;
    expect(advancedAlloys.additionalProjectCosts).deep.eq({redsCost: 3});

    player.playCard(advancedAlloys, Payment.of({megacredits: 9}));

    expect(player.megaCredits).eq(4);

    // Pharmacy Union science tag benefit lines up the TR bump.
    game.deferredActions.pop()?.execute();
    expect(player.megaCredits).eq(4);
    expect(player.terraformRating).eq(20);

    // Pay for the reds cost and gain TR benefit
    game.deferredActions.pop()?.execute();
    expect(player.megaCredits).eq(1);
    expect(player.terraformRating).eq(21);

    // And that's it.
    expect(game.deferredActions).has.length(0);
  });

  it('Reds + Leavitt + Pharmacy Union, #1670', () => {
    const pharmacyUnion = new PharmacyUnion();
    const leavitt = new Leavitt();
    const [game, player/* , player2 */] = testGame(2, {expansions: {colonies: true, turmoil: true}});
    pharmacyUnion.resourceCount = 2;
    player.playedCards.push(pharmacyUnion);

    game.colonies.push(leavitt);

    player.megaCredits = 17;
    setRulingParty(game, PartyName.REDS);

    const buildColonyStandardProject = new BuildColonyStandardProject();
    buildColonyStandardProject.payAndExecute(player, Payment.of({megacredits: buildColonyStandardProject.cost}));
    runAllActions(game);

    expect(cast(player.popWaitingFor(), SelectColony).colonies).does.not.include(leavitt);

    player.megaCredits = 20;
    buildColonyStandardProject.payAndExecute(player, Payment.of({megacredits: buildColonyStandardProject.cost}));
    runAllActions(game);

    expect(player.tags.count(Tag.SCIENCE)).eq(0);

    const selectColony = cast(player.popWaitingFor(), SelectColony);
    expect(selectColony.colonies).includes(leavitt);
    selectColony.cb(leavitt);

    runAllActions(game);
    cast(player.popWaitingFor(), undefined);

    expect(player.tags.count(Tag.SCIENCE)).eq(1);
    expect(player.megaCredits).eq(0);
    expect(player.terraformRating).eq(21);
  });

  for (const run of [
    {source: CardName.INTERPLANETARY_CINEMATICS, played: CardName.VIRUS, expected: 2},
    {source: CardName.CREDICOR, played: CardName.ECOLOGY_RESEARCH, expected: 4},
    {source: CardName.NEIL, played: CardName.DARKSIDE_INCUBATION_PLANT, expected: 1},
  ] as const) {
    it('Loses M€ before other effects pay out ' + JSON.stringify(run), () => {
      [game, player] = testGame(2, {expansions: {ceo: true, colonies: true, moon: true}});
      player.playedCards.push(pharmacyUnion, newCard(run.source));
      // With a disease already here, a science tag resolves without a prompt.
      pharmacyUnion.resourceCount = 1;
      player.megaCredits = 0;

      player.playCard(newProjectCard(run.played)!);
      runAllActions(game);

      expect(player.megaCredits).eq(run.expected);
    });
  }

  it('Loses M€ before Mars First policy 2 pays out', () => {
    [game, player] = testGame(2, {expansions: {turmoil: true}});
    setRulingParty(game, PartyName.MARS, 'mp02');
    player.playedCards.push(pharmacyUnion);
    player.megaCredits = 0;

    player.playCard(new IndustrialMicrobes());
    runAllActions(game);

    expect(pharmacyUnion.resourceCount).eq(1);
    expect(player.megaCredits).eq(2);
  });

  it('Adds the same TR each time a card is checked', () => {
    pharmacyUnion.resourceCount = 1;
    player.playedCards.push(pharmacyUnion, newCard(CardName.HABITAT_MARTE));
    const wetlands = newProjectCard(CardName.WETLANDS)!;

    expect(player.affordOptionsForCard(wetlands).tr).deep.eq({oxygen: 1, tr: 2});
    expect(player.affordOptionsForCard(wetlands).tr).deep.eq({oxygen: 1, tr: 2});
  });
});
