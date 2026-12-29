import {expect} from 'chai';
import {Difficulty} from '@/common/automa/AutomaTypes';
import {BonusCardName} from '@/common/automa/BonusCardName';
import {CardName} from '@/common/cards/CardName';
import {Tag} from '@/common/cards/Tag';
import {ColonyName} from '@/common/colonies/ColonyName';
import {GlobalParameter} from '@/common/GlobalParameter';
import {Phase} from '@/common/Phase';
import {definedOrThrow, toName} from '@/common/utils/utils';
import {MarsBot} from '@/server/automa/MarsBot';
import {SerializedMarsBot} from '@/server/automa/SerializedMarsBot';
import {THARSIS_MARSBOT_BOARD} from '@/server/automa/boards/TharsisMarsBot';
import {MarsBotBonusCard} from '@/server/automa/bonusCards/MarsBotBonusCard';
import {MarsBotBonusCards} from '@/server/automa/bonusCards/MarsBotBonusCards';
import {Banker} from '@/server/awards/Banker';
import {Landlord} from '@/server/awards/Landlord';
import {Ganymede} from '@/server/colonies/Ganymede';
import {Luna} from '@/server/colonies/Luna';
import {Briber} from '@/server/milestones/Briber';
import {Gardener} from '@/server/milestones/Gardener';
import {Mayor} from '@/server/milestones/Mayor';
import {newProjectCard} from '@/server/createCard';
import {TestGameOptions, testGame} from '../TestGame';
import {fakeCard, setTemperature} from '../TestingUtils';
import {setTrack} from './FakeMarsBot';

describe('MarsBot', () => {
  function newMarsBot(options: Partial<TestGameOptions> = {}): MarsBot {
    const [game] = testGame(1, {automa: {enabled: true}, ...options});
    return new MarsBot(game, THARSIS_MARSBOT_BOARD);
  }

  for (const run of [
    {deck: [CardName.MICRO_MILLS], expected: {played: [CardName.MICRO_MILLS], passed: false}},
    {deck: [], expected: {played: [], passed: true}},
  ] as const) {
    it('plays one card a turn, or passes without any, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot();
      marsBot.actionDeck.cards = run.deck.map((name) => definedOrThrow(newProjectCard(name)));
      let turnsEnded = 0;
      marsBot.game.playerIsFinishedTakingActions = () => turnsEnded++;

      marsBot.takeTurn();

      expect(marsBot.playedProjectCards.map(toName)).deep.eq(run.expected.played);
      expect(marsBot.game.hasPassedThisActionPhase(marsBot.player)).eq(run.expected.passed);
      expect(turnsEnded).eq(1);
    });
  }

  // The space after 2 on the Plant track is a greenery, and no track starts next to one.
  for (const run of [
    {spaceLeft: true, expected: {greeneries: 1, position: 3, failedActions: 0, megacredits: 2}},
    {spaceLeft: false, expected: {greeneries: 0, position: 2, failedActions: 1, megacredits: 5}},
  ] as const) {
    it('places a final greenery for a track about to reach one, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot();
      setTrack(marsBot, Tag.PLANT, 2);
      let failedActions = 0;
      marsBot.notifyFailedAction = () => failedActions++;
      if (!run.spaceLeft) {
        marsBot.game.board.getAvailableSpacesForGreenery = () => [];
      }

      marsBot.placeFinalGreeneries();

      expect(marsBot.game.board.getGreeneries(marsBot.player)).has.length(run.expected.greeneries);
      expect(marsBot.marsBotBoard.trackPosition(Tag.PLANT)).eq(run.expected.position);
      expect(failedActions).eq(run.expected.failedActions);
      expect(marsBot.megacredits).eq(run.expected.megacredits);
      expect(marsBot.game.getOxygenLevel()).eq(0);
    });
  }

  for (const run of [
    {generation: 19, prelude: false, expected: false},
    {generation: 20, prelude: false, expected: true},
    {generation: 17, prelude: true, expected: false},
    {generation: 18, prelude: true, expected: true},
  ] as const) {
    it('wins at the generation limit, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot({expansions: {prelude: run.prelude}});
      marsBot.game.generation = run.generation;

      expect(marsBot.isInstantWin()).eq(run.expected);
    });
  }

  it('scores its M€ at the end of the game', () => {
    const marsBot = newMarsBot();
    marsBot.game.generation = 15;
    marsBot.megacredits = 16; // 1 VP for each 5 M€ in generation 15

    expect(marsBot.getVictoryPoints().total).eq(marsBot.player.terraformRating + 3);
  });

  it('restores what it saved', () => {
    const saved: SerializedMarsBot = {
      trackPositions: [1, 2, 3, 4, 5, 6, 7],
      trackRegressedPositions: [[2], [], [], [], [], [], [8, 9]],
      megacredits: 12,
      actionDeckCardNames: [CardName.MICRO_MILLS, BonusCardName.LOBBYISTS],
      bonusDeck: {drawPile: [BonusCardName.METEOR_SHOWER, CardName.BIRDS], discardPile: [BonusCardName.INVASIVE_SPECIES]},
      playedProjectCardNames: [CardName.FISH],
      terraformRating: 31,
      globalParameterSteps: {...newMarsBot().player.globalParameterSteps, [GlobalParameter.OXYGEN]: 3},
      corpSpecificState: {plantResources: 2},
      destroyedBonusCards: 1,
      floaters: 2,
      hasSecondTradeFleet: true,
      markerSpaceIds: ['35'],
      neuralInstanceSpaceId: '36',
      shippingBoard: {[ColonyName.LUNA]: 3},
      temperatureRaises: 4,
      firstTurnCheckedGeneration: 5,
      corpId: CardName.HELION,
      triggeredCubePositions: ['0:3'],
      vpByGeneration: [20, 24],
    };
    const [game] = testGame(1, {automa: {enabled: true}});
    const random = game.rng.serialize();

    const marsBot = MarsBot.deserialize(saved, game, THARSIS_MARSBOT_BOARD);

    expect(marsBot.serialize()).deep.eq(saved);
    // A loaded game goes on with the random numbers it was saved with.
    expect(game.rng.serialize()).deep.eq(random);
  });

  it('gains M€, and loses no more than it has', () => {
    const gained = 4;
    const marsBot = newMarsBot();

    marsBot.gainMc(gained);
    marsBot.gainMc(-1);

    expect(marsBot.megacredits).eq(gained);
    expect(marsBot.loseMc(gained + 3)).eq(gained);
    expect(marsBot.megacredits).eq(0);
  });

  it('raises and lowers its TR', () => {
    const marsBot = newMarsBot();
    const tr = marsBot.player.terraformRating;

    marsBot.raiseTR(3);
    marsBot.raiseTR(-1);

    expect(marsBot.player.terraformRating).eq(tr + 2);
  });

  for (const run of [
    {options: {expansions: {venus: true}}, floaters: 2, titan: 0},
    {options: {expansions: {colonies: true}}, floaters: 0, titan: 2},
    {options: {expansions: {venus: true, colonies: true}}, floaters: 2, titan: 0},
  ]) {
    it(`keeps floaters where the expansions put them, ${JSON.stringify(run)}`, () => {
      const marsBot = newMarsBot(run.options);

      marsBot.addFloaters(3);
      marsBot.spendFloaters(1);

      expect(marsBot.floaters).eq(run.floaters);
      expect(marsBot.shippingBoard.get(ColonyName.TITAN)).eq(run.titan);
    });
  }

  for (const options of [{expansions: {venus: true}}, {expansions: {colonies: true}}]) {
    it(`cannot spend more floaters than it has, ${JSON.stringify(options)}`, () => {
      const marsBot = newMarsBot(options);
      marsBot.addFloaters(1);

      expect(() => marsBot.spendFloaters(2)).to.throw(/spends 2 floaters but has 1/);
    });
  }

  for (const run of [
    {temperature: -30, steps: 2, raises: 2},
    {temperature: 6, steps: 2, raises: 1},
    {temperature: 8, steps: 1, raises: 0},
  ] as const) {
    it(`counts the temperature steps it raises, ${JSON.stringify(run)}`, () => {
      const marsBot = newMarsBot();
      setTemperature(marsBot.game, run.temperature);

      marsBot.raiseTemperature(run.steps);

      expect(marsBot.temperatureRaises).eq(run.raises);
    });
  }

  for (const run of [
    {temperature: -30, raisedTemperature: -28, raisedOxygen: 0}, // 19 temperature steps left, 14 oxygen
    {temperature: 0, raisedTemperature: 0, raisedOxygen: 1}, // 4 temperature steps left, 14 oxygen
  ]) {
    it(`raises the parameter furthest from completion, ${JSON.stringify(run)}`, () => {
      const marsBot = newMarsBot();
      setTemperature(marsBot.game, run.temperature);

      expect(marsBot.advanceFurthestParameter(BonusCardName.LOBBYISTS)).is.true;

      expect(marsBot.game.getTemperature()).eq(run.raisedTemperature);
      expect(marsBot.game.getOxygenLevel()).eq(run.raisedOxygen);
    });
  }

  it('places a greenery and raises the oxygen', () => {
    const marsBot = newMarsBot();

    expect(marsBot.maybePlaceGreenery()).is.true;

    expect(marsBot.game.board.getGreeneries(marsBot.player)).has.length(1);
    expect(marsBot.game.getOxygenLevel()).eq(1);
  });

  it('places a greenery only where the filter accepts', () => {
    const marsBot = newMarsBot();

    expect(marsBot.maybePlaceGreenery(() => false)).is.false;

    expect(marsBot.game.board.getGreeneries(marsBot.player)).is.empty;
  });

  it('scores an award by its MarsBot rule, else as a player would', () => {
    const marsBot = newMarsBot();
    marsBot.marsBotBoard.tracks[0].position = 3;
    marsBot.maybePlaceGreenery();

    expect(marsBot.awardValue(new Banker())).eq(3);
    expect(marsBot.awardValue(new Landlord())).eq(1);
  });

  it('claims a milestone it meets', () => {
    const marsBot = newMarsBot();
    marsBot.raiseTR(35 - marsBot.player.terraformRating);

    expect(marsBot.maybeClaimMilestone()).is.true;

    expect(marsBot.game.claimedMilestones.map((claimed) => claimed.milestone.name)).deep.eq(['Terraformer']);
  });

  it('funds the award it leads by the most', () => {
    const marsBot = newMarsBot();
    // Miner and Thermalist both start 5 ahead, and a tie goes to Thermalist, so move the space track on.
    marsBot.marsBotBoard.tracks[definedOrThrow(marsBot.marsBotBoard.tagToTrack[Tag.SPACE])].position = 3;

    expect(marsBot.maybeFundAward()).is.true;

    expect(marsBot.game.fundedAwards.map((funded) => funded.award.name)).deep.eq(['Miner']);
  });

  it('gives back TR and M€ gained under Government Intervention, keeping what it may keep', () => {
    const megacredits = 4;
    const kept = 2;
    const marsBot = newMarsBot();
    marsBot.megacredits = megacredits;
    const tr = marsBot.player.terraformRating;

    marsBot.withoutTRorMcGain(() => {
      marsBot.raiseTR(1);
      marsBot.gainMc(5);
      marsBot.mcKeptThroughIntervention = kept;
    });

    expect(marsBot.player.terraformRating).eq(tr);
    expect(marsBot.megacredits).eq(megacredits + kept);
    expect(marsBot.mcKeptThroughIntervention).is.undefined;
  });

  it('resolves a bonus card by name', () => {
    const marsBot = newMarsBot();
    const tr = marsBot.player.terraformRating;

    marsBot.resolveBonusCard(BonusCardName.GOVERNMENT_SUBSIDY);

    expect(marsBot.player.terraformRating).eq(tr + 1);
  });

  for (const run of [
    {card: BonusCardName.GOVERNMENT_SUBSIDY, plants: 0, destroyed: 0, discardPile: [BonusCardName.GOVERNMENT_SUBSIDY]},
    // Meteor Shower is destroyed when the player loses 3 plants or more
    {card: BonusCardName.METEOR_SHOWER, plants: 5, destroyed: 1, discardPile: []},
  ]) {
    it(`discards the bonus card it draws, or counts it destroyed, ${JSON.stringify(run)}`, () => {
      const marsBot = newMarsBot();
      marsBot.bonusDeck.drawPile = [MarsBotBonusCards.create(run.card)];
      marsBot.humanPlayer.plants = run.plants;

      marsBot.maybeDrawAndResolveBonusCard();

      expect(marsBot.destroyedBonusCards).eq(run.destroyed);
      expect(marsBot.bonusDeck.serialize()).deep.eq({drawPile: [], discardPile: run.discardPile});
    });
  }

  it('puts a bonus card at the bottom of the bonus deck', () => {
    const marsBot = newMarsBot();
    marsBot.bonusDeck.drawPile = [MarsBotBonusCards.create(BonusCardName.METEOR_SHOWER)];

    marsBot.addBonusCardToBottomOfBonusDeck(BonusCardName.INVESTORS);

    expect(marsBot.bonusDeck.serialize().drawPile).deep.eq([BonusCardName.INVESTORS, BonusCardName.METEOR_SHOWER]);
  });

  for (const run of [
    {expansions: {turmoil: true}, expected: BonusCardName.PARTY_POLITICS},
    {expansions: {colonies: true}, expected: BonusCardName.SHIPPING_LINES},
  ]) {
    it("builds an action deck with no corp's cards, " + JSON.stringify(run), () => {
      const marsBot = newMarsBot({expansions: run.expansions});
      marsBot.game.generation = 2;
      marsBot.bonusDeck.drawPile = [];

      marsBot.actionDeck.buildResearchDeck();

      const bonusCards = marsBot.actionDeck.cards.filter((card) => card instanceof MarsBotBonusCard);
      expect(bonusCards).deep.eq([MarsBotBonusCards.create(run.expected)]);
    });
  }

  it('keeps corp state, 0 until set', () => {
    const marsBot = newMarsBot();

    expect(marsBot.getCorpState('plantResources')).eq(0);
    marsBot.setCorpState('plantResources', 2);
    expect(marsBot.getCorpState('plantResources')).eq(2);
  });

  it('leaves a track at its end where it is', () => {
    const marsBot = newMarsBot();
    const track = marsBot.marsBotBoard.tracks[0];
    const end = track.definition.layout.length - 1;
    track.position = end;

    marsBot.maybeAdvanceTrack(0);

    expect(track.position).eq(end);
  });

  // Space 1 of the Building and Plant tracks carries no icon, so only the tracks move.
  it('plays a project card, advancing the track of each tag', () => {
    const marsBot = newMarsBot();
    const card = fakeCard({tags: [Tag.BUILDING, Tag.PLANT]});

    marsBot.resolveProjectCard(card);

    expect(marsBot.playedProjectCards).deep.eq([card]);
    expect(marsBot.marsBotBoard.trackPosition(Tag.BUILDING)).eq(1);
    expect(marsBot.marsBotBoard.trackPosition(Tag.PLANT)).eq(1);
  });

  for (const run of [
    {firstTagOnly: false, expected: {building: 1, plant: 1}},
    {firstTagOnly: true, expected: {building: 1, plant: 0}},
  ]) {
    it('draws the top project card and plays it, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot();
      const top = fakeCard({tags: [Tag.BUILDING, Tag.PLANT]});
      marsBot.game.projectDeck.drawPile = [fakeCard({tags: [Tag.SCIENCE]}), top];

      if (run.firstTagOnly) {
        marsBot.maybeDrawAndResolveProjectCardFirstTagOnly();
      } else {
        marsBot.maybeDrawAndResolveProjectCard();
      }

      expect(marsBot.playedProjectCards).deep.eq([top]);
      expect(marsBot.marsBotBoard.trackPosition(Tag.BUILDING)).eq(run.expected.building);
      expect(marsBot.marsBotBoard.trackPosition(Tag.PLANT)).eq(run.expected.plant);
    });
  }

  it('draws no project card once the game has ended', () => {
    const marsBot = newMarsBot();
    const top = fakeCard({tags: [Tag.BUILDING]});
    marsBot.game.projectDeck.drawPile = [top];
    marsBot.game.phase = Phase.END;

    marsBot.maybeDrawAndResolveProjectCard();

    expect(marsBot.playedProjectCards).is.empty;
    expect(marsBot.game.projectDeck.drawPile).deep.eq([top]);
  });

  /** Returns a bot in a game with only the Luna and Ganymede tiles, since a colony on Europa places an ocean. */
  function newMarsBotWithColonyTiles(botOnBothTiles: boolean): MarsBot {
    const marsBot = newMarsBot();
    const tiles = [new Luna(), new Ganymede()];
    if (botOnBothTiles) {
      for (const tile of tiles) {
        tile.colonies.push(marsBot.player.id);
      }
    }
    marsBot.game.colonies = tiles;
    return marsBot;
  }

  function botColonyCount(marsBot: MarsBot): number {
    return marsBot.game.colonies.filter((colony) => colony.colonies.includes(marsBot.player.id)).length;
  }

  for (const run of [
    {botOnBothTiles: false, expected: true},
    {botOnBothTiles: true, expected: false},
  ]) {
    it('knows whether a colony tile has room, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBotWithColonyTiles(run.botOnBothTiles);

      expect(marsBot.canPlaceColony()).eq(run.expected);
    });
  }

  for (const run of [
    {botOnBothTiles: false, expected: {placed: true, coloniesAdded: 1}},
    {botOnBothTiles: true, expected: {placed: false, coloniesAdded: 0}},
  ]) {
    it('builds a colony only when a tile has room, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBotWithColonyTiles(run.botOnBothTiles);
      const before = botColonyCount(marsBot);

      expect(marsBot.maybePlaceRandomColony()).eq(run.expected.placed);

      expect(botColonyCount(marsBot)).eq(before + run.expected.coloniesAdded);
    });
  }

  // The count starts at 1 on the first option and wraps around. A cost of 0 picks the last one.
  for (const run of [
    {cost: 1, expected: 'a'},
    {cost: 3, expected: 'c'},
    {cost: 4, expected: 'a'},
    {cost: 26, expected: 'b'},
    {cost: 0, expected: 'c'},
  ] as const) {
    it('breakTie ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot();
      marsBot.game.projectDeck.drawPile.push(fakeCard({cost: run.cost}));

      expect(marsBot.breakTie(['a', 'b', 'c'])).eq(run.expected);
    });
  }

  it('breakTie picks an option when no project card is left', () => {
    const marsBot = newMarsBot();
    marsBot.game.projectDeck.drawPile = [];
    marsBot.game.projectDeck.discardPile = [];

    expect(marsBot.breakTie(['a', 'b', 'c'])).is.oneOf(['a', 'b', 'c']);
  });
  for (const run of [
    {difficulty: Difficulty.EASY, expected: 3},
    {difficulty: Difficulty.NORMAL, expected: 5},
    {difficulty: Difficulty.HARD, expected: 5},
    {difficulty: Difficulty.BRUTAL, expected: 5},
  ] as const) {
    it('pays the Failed Action M€ of its difficulty, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot({automa: {enabled: true, difficulty: run.difficulty}});

      expect(marsBot.failedActionMc).eq(run.expected);
    });
  }

  for (const run of [
    {difficulty: Difficulty.EASY, expected: -2},
    {difficulty: Difficulty.NORMAL, expected: 3},
    {difficulty: Difficulty.HARD, expected: 3},
    {difficulty: Difficulty.BRUTAL, expected: 3},
  ] as const) {
    it('lowers its award values on Easy, ' + JSON.stringify(run), () => {
      const marsBot = newMarsBot({automa: {enabled: true, difficulty: run.difficulty}});
      marsBot.marsBotBoard.tracks[0].position = 3;

      expect(marsBot.awardValue(new Banker())).eq(run.expected);
    });
  }

  for (const run of [
    {difficulty: Difficulty.EASY, claimed: 1, megacredits: 16, expected: {claimed: 1, megacredits: 16}},
    {difficulty: Difficulty.NORMAL, claimed: 1, megacredits: 16, expected: {claimed: 1, megacredits: 16}},
    {difficulty: Difficulty.HARD, claimed: 1, megacredits: 16, expected: {claimed: 3, megacredits: 0}},
    {difficulty: Difficulty.BRUTAL, claimed: 1, megacredits: 16, expected: {claimed: 3, megacredits: 0}},
    {difficulty: Difficulty.HARD, claimed: 1, megacredits: 7, expected: {claimed: 1, megacredits: 7}},
    {difficulty: Difficulty.HARD, claimed: 0, megacredits: 16, expected: {claimed: 0, megacredits: 16}},
  ] as const) {
    it("claims a milestone on each generation's first turn on Hard and Brutal, " + JSON.stringify(run), () => {
      const marsBot = newMarsBot({automa: {enabled: true, difficulty: run.difficulty}});
      if (run.claimed === 1) {
        marsBot.game.claimedMilestones.push({player: marsBot.humanPlayer, milestone: new Gardener()});
      }
      // MarsBot meets Terraformer and Mayor
      marsBot.raiseTR(35 - marsBot.player.terraformRating);
      marsBot.placeCity();
      marsBot.placeCity();
      marsBot.placeCity();
      marsBot.megacredits = run.megacredits;
      marsBot.game.playerIsFinishedTakingActions = () => {};

      marsBot.takeTurn();
      marsBot.game.generation++;
      marsBot.takeTurn();

      const actual = {claimed: marsBot.game.claimedMilestones.length, megacredits: marsBot.megacredits};
      expect(actual).deep.eq(run.expected);
    });
  }

  it('claims no second milestone on the first turn when reloaded in the middle of a generation', () => {
    const marsBot = newMarsBot({automa: {enabled: true, difficulty: Difficulty.HARD}});
    const game = marsBot.game;
    game.claimedMilestones.push({player: marsBot.humanPlayer, milestone: new Gardener()});
    // MarsBot meets Terraformer and Mayor
    marsBot.raiseTR(35 - marsBot.player.terraformRating);
    marsBot.placeCity();
    marsBot.placeCity();
    marsBot.placeCity();
    marsBot.megacredits = 16;
    game.playerIsFinishedTakingActions = () => {};
    marsBot.takeTurn();
    expect(game.claimedMilestones).has.length(2);
    const reloaded = MarsBot.deserialize(marsBot.serialize(), game, THARSIS_MARSBOT_BOARD);

    reloaded.takeTurn();

    expect(game.claimedMilestones).has.length(2);
  });

  for (const run of [
    {megacredits: 19, expected: {claimed: 2, megacredits: 19}},
    {megacredits: 20, expected: {claimed: 3, megacredits: 0}},
  ]) {
    it("pays Briber's 12 M€ on top of the Hard mode 8 M€, " + JSON.stringify(run), () => {
      const marsBot = newMarsBot({automa: {enabled: true, difficulty: Difficulty.HARD}});
      marsBot.game.milestones = [new Briber()];
      marsBot.game.claimedMilestones.push(
        {player: marsBot.humanPlayer, milestone: new Gardener()},
        {player: marsBot.humanPlayer, milestone: new Mayor()});
      marsBot.megacredits = run.megacredits;
      marsBot.game.playerIsFinishedTakingActions = () => {};

      marsBot.takeTurn();

      const actual = {claimed: marsBot.game.claimedMilestones.length, megacredits: marsBot.megacredits};
      expect(actual).deep.eq(run.expected);
    });
  }
});
