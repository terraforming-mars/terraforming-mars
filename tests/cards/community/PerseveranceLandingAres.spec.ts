import {expect} from 'chai';
import {PerseveranceLandingAres} from '@/server/cards/community/PerseveranceLandingAres';
import {GameCards} from '@/server/GameCards';
import {DEFAULT_GAME_OPTIONS, GameOptions} from '@/server/game/GameOptions';
import {IGame} from '@/server/IGame';
import {SelectSpace} from '@/server/inputs/SelectSpace';
import {SpaceBonus} from '@/common/boards/SpaceBonus';
import {CardName} from '@/common/cards/CardName';
import {TileType} from '@/common/TileType';
import {cast, toName} from '@/common/utils/utils';
import {testGame} from '../../TestGame';
import {TestPlayer} from '../../TestPlayer';
import {runAllActions} from '../../TestingUtils';

describe('PerseveranceLandingAres', () => {
  let card: PerseveranceLandingAres;
  let player: TestPlayer;
  let game: IGame;

  beforeEach(() => {
    card = new PerseveranceLandingAres();
    [game, player] = testGame(2, {expansions: {ares: true}});
  });

  it('play', () => {
    player.playCard(card);
    runAllActions(game);
    const selectSpace = cast(player.popWaitingFor(), SelectSpace);
    const space = selectSpace.spaces[0];
    selectSpace.cb(space);

    expect(space.tile?.tileType).to.eq(TileType.PERSEVERANCE_LANDING);
    expect(space.adjacency).to.deep.eq({bonus: [SpaceBonus.MEGACREDITS]});
  });

  for (const run of [
    {ares: true, expected: {included: CardName.PERSEVERANCE_LANDING_ARES, excluded: CardName.PERSEVERANCE_LANDING}},
    {ares: false, expected: {included: CardName.PERSEVERANCE_LANDING, excluded: CardName.PERSEVERANCE_LANDING_ARES}},
  ] as const) {
    it('deck ' + JSON.stringify(run), () => {
      const gameOptions: GameOptions = {
        ...DEFAULT_GAME_OPTIONS,
        expansions: {...DEFAULT_GAME_OPTIONS.expansions, community: true, ares: run.ares},
      };
      const names = new GameCards(gameOptions).getProjectCards().map(toName);

      expect(names).to.contain(run.expected.included);
      expect(names).to.not.contain(run.expected.excluded);
    });
  }
});
