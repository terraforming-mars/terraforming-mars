import {expect} from 'chai';
import {TempestInc} from '@/server/cards/community/TempestInc';
import {IGame} from '@/server/IGame';
import {OrOptions} from '@/server/inputs/OrOptions';
import {cast} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions, setOxygenLevel, setTemperature} from '../../TestingUtils';
import {assertPlaceOcean} from '../../assertions';

describe('TempestInc', () => {
  let card: TempestInc;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new TempestInc();
    [game, player] = testGame(1);
    player.playedCards.push(card);
  });

  it('Initial action', () => {
    card.initialAction(player);
    runAllActions(game);

    expect(game.getOxygenLevel()).to.eq(2);
  });

  it('Adds a floater when there is nothing to spend', () => {
    expect(card.action(player)).is.undefined;
    expect(card.resourceCount).to.eq(1);
  });

  it('Raises temperature', () => {
    card.resourceCount = 1;

    const orOptions = cast(card.action(player), OrOptions);
    const raises = cast(orOptions.options[0], OrOptions);
    raises.options.find((o) => o.title === 'Increase temperature')?.cb(undefined);

    expect(card.resourceCount).to.eq(0);
    expect(game.getTemperature()).to.eq(-28);
  });

  it('Places an ocean', () => {
    card.resourceCount = 1;

    const orOptions = cast(card.action(player), OrOptions);
    const raises = cast(orOptions.options[0], OrOptions);
    raises.options.find((o) => o.title === 'Place an ocean')?.cb(undefined);
    runAllActions(game);
    assertPlaceOcean(player, player.popWaitingFor());

    expect(card.resourceCount).to.eq(0);
    expect(game.board.getOceanSpaces()).has.lengthOf(1);
  });

  it('Omits maxed parameters', () => {
    card.resourceCount = 1;
    setTemperature(game, 8);
    setOxygenLevel(game, 14);

    const orOptions = cast(card.action(player), OrOptions);
    const raises = cast(orOptions.options[0], OrOptions);

    expect(raises.options.map((o) => o.title)).deep.eq(['Place an ocean']);
  });
});
