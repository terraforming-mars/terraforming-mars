import {expect} from 'chai';
import {SelectPlayer} from '../../src/server/inputs/SelectPlayer';
import {TestPlayer} from '../TestPlayer';
import {testGame} from '../TestGame';
import {IPlayer} from '../../src/server/IPlayer';

describe('SelectPlayer', () => {
  let players: Array<TestPlayer>;
  let selected: IPlayer | undefined;
  const cb = (player: IPlayer) => {
    selected = player;
    return undefined;
  };

  beforeEach(() => {
    [/* unused */, ...players] = testGame(3);
    selected = undefined;
  });

  it('Simple - Player by id', () => {
    const selectPlayer = new SelectPlayer([players[0], players[1]], '').andThen(cb);
    selectPlayer.process({type: 'player', player: players[0].color});
    expect(selected).eq(players[0]);
  });

  it('Cannot select unavailable player', () => {
    const selectPlayer = new SelectPlayer([players[0], players[1]], '').andThen(cb);
    expect(() => selectPlayer.process({type: 'player', player: players[2].color}))
      .to.throw(Error, /Player not available/);
  });

  it('Selects MarsBot by default', () => {
    const [game, player] = testGame(1, {automa: true});
    const marsBotPlayer = game.marsBotPlayer!;

    expect(new SelectPlayer([player, marsBotPlayer], '').toModel().selected).eq(marsBotPlayer.color);
    expect(new SelectPlayer([player], '').toModel().selected).is.undefined;
  });
});
