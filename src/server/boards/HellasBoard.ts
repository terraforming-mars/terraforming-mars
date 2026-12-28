import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {SpaceName} from '../../common/boards/SpaceName';
import {SpaceCosts} from './Board';
import {Space} from './Space';
import {HELLAS_BONUS_OCEAN_COST} from '../../common/constants';
import {BoardBuilder} from './BoardBuilder';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {IGame} from '../IGame';
import {MarsBoard} from './MarsBoard';

export class HellasBoard extends MarsBoard {
  public static newInstance(gameOptions: GameOptions, rng: Random): HellasBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const DRAW_CARD = SpaceBonus.DRAW_CARD;
    const HEAT = SpaceBonus.HEAT;
    const TITANIUM = SpaceBonus.TITANIUM;

    // y=0
    builder.row((r) => r.ocean(PLANT, PLANT).land(PLANT, PLANT).land(PLANT, PLANT).land(PLANT, STEEL).land(PLANT));
    // y=1
    builder.row((r) => r.ocean(PLANT, PLANT).land(PLANT, PLANT).land(PLANT).land(PLANT, STEEL).land(PLANT).land(PLANT));
    // y=2
    builder.row((r) => r.ocean(PLANT).land(PLANT).land(STEEL).land(STEEL).land().land(PLANT, PLANT).land(PLANT, DRAW_CARD));
    // y=3
    builder.row((r) => r.ocean(PLANT).land(PLANT).land(STEEL).land(STEEL, STEEL).land(STEEL).ocean(PLANT).ocean(PLANT).land(PLANT));
    // y=4
    builder.row((r) => r.land(DRAW_CARD).land().land().land(STEEL, STEEL).land().ocean(DRAW_CARD).ocean(HEAT, HEAT, HEAT).ocean().land(PLANT));
    // y=5
    builder.row((r) => r.land(TITANIUM).land().land(STEEL).land().land().ocean().ocean(STEEL).land());
    // y=6
    builder.row((r) => r.ocean(TITANIUM, TITANIUM).land().land().land(DRAW_CARD).land().land().land(TITANIUM));
    // y=7
    builder.row((r) => r.land(STEEL).land(DRAW_CARD).land(HEAT, HEAT).land(HEAT, HEAT).land(TITANIUM).land(TITANIUM));
    // y=8
    builder.row((r) => r.land().land(HEAT, HEAT).land(SpaceBonus.OCEAN).doNotShuffleLastSpace().land(HEAT, HEAT).land());


    const spaces = builder.build();
    return new HellasBoard(spaces);
  }

  public override spaceCosts(space: Space, game: IGame): SpaceCosts {
    const costs = super.spaceCosts(space, game);
    if (space.id === SpaceName.HELLAS_OCEAN_TILE && game.canAddOcean()) {
      costs.megacredits = HELLAS_BONUS_OCEAN_COST;
      costs.tr.oceans = 1;
    }
    return costs;
  }
}
