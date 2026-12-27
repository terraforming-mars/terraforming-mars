import {expect} from 'chai';
import {SelectProjectCardToPlay} from '../../src/server/inputs/SelectProjectCardToPlay';
import {AquiferPumping} from '../../src/server/cards/base/AquiferPumping';
import {IoMiningIndustries} from '../../src/server/cards/base/IoMiningIndustries';
import {TestPlayer} from '../TestPlayer';
import {IProjectCard} from '../../src/server/cards/IProjectCard';
import {CardName} from '../../src/common/cards/CardName';
import {Payment} from '../../src/common/inputs/Payment';
import {testGame} from '../TestGame';
import {runAllActions, setTemperature} from '../TestingUtils';
import {BoardName} from '@/common/boards/BoardName';
import {SpaceName} from '@/common/boards/SpaceName';
import {Resource} from '@/common/Resource';
import {TileType} from '@/common/TileType';
import {cast} from '@/common/utils/utils';
import {newProjectCard} from '@/server/createCard';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {Units} from '@/common/Units';

describe('SelectProjectCardToPlay', () => {
  let player: TestPlayer;
  let aquiferPumping: IProjectCard;
  let ioMiningIndustries: IProjectCard;
  let called: boolean;
  let selectProjectCardToPlay: SelectProjectCardToPlay;

  const cb = () => {
    called = true;
    return undefined;
  };

  beforeEach(() => {
    [/* game */, player] = testGame(1);
    aquiferPumping = new AquiferPumping();
    ioMiningIndustries = new IoMiningIndustries();
    called = false;
    selectProjectCardToPlay = new SelectProjectCardToPlay(
      player,
      [aquiferPumping, ioMiningIndustries],
    ).andThen(cb);
  });

  it('Did not pay enough', () => {
    expect(() => selectProjectCardToPlay.process({
      type: 'projectCard',
      card: CardName.AQUIFER_PUMPING,
      payment: Payment.of({}),
    })).to.throw(/Did not spend enough to pay for card/);
  });
  it('Spending what you do not have', () => {
    expect(() => selectProjectCardToPlay.process({
      type: 'projectCard',
      card: CardName.AQUIFER_PUMPING,
      payment: Payment.of({megacredits: 18}),
    })).to.throw(/You do not have that many resources to spend/);
  });

  it('Success', () => {
    player.megaCredits = 20;
    expect(called).is.false;
    expect(player.playedCards.length).eq(0);
    selectProjectCardToPlay.process({
      type: 'projectCard',
      card: CardName.AQUIFER_PUMPING,
      payment: Payment.of({megacredits: 18}),
    });
    expect(called).is.true;
    expect(player.megaCredits).eq(2);
    expect(player.playedCards).has.length(1);
    expect(player.playedCards.get(CardName.AQUIFER_PUMPING)).is.not.undefined;
  });

  it('Cannot play a disabled card', () => {
    selectProjectCardToPlay = new SelectProjectCardToPlay(
      player,
      [aquiferPumping, ioMiningIndustries],
      {enabled: [false, true]},
    ).andThen(cb);
    player.megaCredits = 20;
    expect(() => selectProjectCardToPlay.process({
      type: 'projectCard',
      card: CardName.AQUIFER_PUMPING,
      payment: Payment.of({megacredits: 18}),
    })).to.throw(/Unavailable card/);
    expect(called).is.false;
    expect(player.megaCredits).eq(20);
    expect(player.playedCards).has.length(0);
  });

  // Both cards place a tile, and the only space left is the south pole of Hellas, which costs another 6 M€.
  // The player has just enough M€ for the card alone. Paying 6 M€ of it with 3 steel keeps the 6 M€ for the space.
  for (const run of [
    {
      cardName: CardName.CORPORATE_STRONGHOLD,
      payment: {megacredits: 11},
      expected: {success: false, stock: {megacredits: 11, steel: 3}},
    },
    {
      cardName: CardName.CORPORATE_STRONGHOLD,
      payment: {megacredits: 5, steel: 3},
      expected: {success: true, stock: {megacredits: 0, steel: 0}},
    },
    {
      cardName: CardName.ARTIFICIAL_LAKE,
      payment: {megacredits: 15},
      expected: {success: false, stock: {megacredits: 15, steel: 3}},
    },
    {
      cardName: CardName.ARTIFICIAL_LAKE,
      payment: {megacredits: 9, steel: 3},
      expected: {success: true, stock: {megacredits: 0, steel: 0}},
    },
  ] as const) {
    it('Payment leaves enough for the only space ' + JSON.stringify(run), () => {
      const [game, player] = testGame(2, {boardName: BoardName.HELLAS});

      // Set up the board.
      const southPole = game.board.getSpaceOrThrow(SpaceName.HELLAS_OCEAN_TILE);
      for (const space of game.board.getNonReservedLandSpaces()) {
        if (space !== southPole) {
          space.tile = {tileType: TileType.GREENERY};
        }
      }

      // Set up conditions for each card.
      switch (run.cardName) {
      case CardName.ARTIFICIAL_LAKE:
        setTemperature(game, -6);
        break;
      case CardName.CORPORATE_STRONGHOLD:
        player.production.add(Resource.ENERGY, 1);
        break;
      }
      const card = newProjectCard(run.cardName)!;
      player.megaCredits = card.cost;

      // Both cards have building tags, so it's possible to pay in part with steel.
      player.steel = 3;

      try {
        const input = new SelectProjectCardToPlay(player, [card]);
        input.process({type: 'projectCard', card: run.cardName, payment: Payment.of(run.payment)});

        expect(run.expected.success).is.true;
        runAllActions(game);
        const selectSpace = cast(player.popWaitingFor(), SelectSpace);
        expect(selectSpace.spaces).deep.eq([southPole]);
        selectSpace.cb(southPole);
        runAllActions(game);
        expect(southPole.tile).is.not.undefined;
      } catch (e) {
        expect(run.expected.success).is.false;
        expect((e as Error).message).matches(/leaves too few M€/);
      }

      expect(player.stock.asUnits()).deep.eq(Units.of(run.expected.stock));
    });
  }
});
