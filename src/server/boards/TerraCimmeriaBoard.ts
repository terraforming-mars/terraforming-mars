import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardBuilder} from './BoardBuilder';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {MarsBoard} from './MarsBoard';
import {Space} from './Space';
import {CanAffordOptions, IPlayer} from '../IPlayer';
import {TERRA_CIMMERIA_COLONY_COST} from '../../common/constants';

export class TerraCimmeriaBoard extends MarsBoard {
  public static newInstance(gameOptions: GameOptions, rng: Random): TerraCimmeriaBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const DRAW_CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const COLONY = SpaceBonus.COLONY;

    // y=0
    builder.row((r) => r.ocean().land(PLANT).volcanic(STEEL).land(PLANT).ocean(PLANT, PLANT));
    // y=1
    builder.row((r) => r.ocean(TITANIUM, TITANIUM).land().land().land().land(PLANT, STEEL).ocean(PLANT));
    // y=2
    builder.row((r) => r.land().land().land(COLONY).doNotShuffleLastSpace().land().land().land(PLANT).land());
    // y=3
    builder.row((r) => r.volcanic(STEEL).land().land(STEEL).land().land(STEEL, STEEL).land().volcanic(TITANIUM, TITANIUM).land(DRAW_CARD));
    // y=4
    builder.row((r) => r.land().land().land().land(STEEL).land(STEEL).land(DRAW_CARD).land().land(STEEL, DRAW_CARD).ocean());
    // y=5
    builder.row((r) => r.volcanic(DRAW_CARD, DRAW_CARD).land().land(TITANIUM, STEEL, STEEL).land().land(TITANIUM).land(STEEL, STEEL).land().land(STEEL, STEEL));
    // y=6
    builder.row((r) => r.land(PLANT, PLANT).land(TITANIUM).land().land(PLANT, STEEL, STEEL).land(PLANT, PLANT).land(PLANT).ocean(PLANT, PLANT));
    // y=7
    builder.row((r) => r.ocean().land(PLANT).land(TITANIUM).land(DRAW_CARD).land(PLANT, PLANT).ocean(PLANT, PLANT));
    // y=8
    builder.row((r) => r.ocean(PLANT, PLANT).ocean(PLANT).ocean(PLANT).land(PLANT).ocean(PLANT));

    const spaces = builder.build();

    // Remove colony bonuses when colonies is not in the game.
    if (gameOptions.expansions.colonies !== true) {
      spaces.forEach((space) => space.bonus = space.bonus.filter((bonus) => bonus !== COLONY));
    }
    return new TerraCimmeriaBoard(spaces);
  }

  public override spaceCosts(space: Space) {
    const costs = super.spaceCosts(space);
    if (space.bonus.includes(SpaceBonus.COLONY)) {
      costs.megacredits = TERRA_CIMMERIA_COLONY_COST;
    }
    return costs;
  }

  public override getAvailableSpacesOnLand(player: IPlayer, canAffordOptions?: CanAffordOptions) {
    const spaces = super.getAvailableSpacesOnLand(player, canAffordOptions);
    if (player.isMarsBot) {
      // MarsBot can always place on the colony hexes, it just gets nothing when no colony is left.
      return spaces;
    }
    const cost = (canAffordOptions?.cost ?? 0) + TERRA_CIMMERIA_COLONY_COST;
    return spaces.filter((space) => {
      if (space.bonus.includes(SpaceBonus.COLONY)) {
        if (player.colonies.getPlayableColonies(/* allowDuplicate= */ false, {...canAffordOptions, cost}).length === 0) {
          return false;
        }
      }
      return true;
    });
  }
}
