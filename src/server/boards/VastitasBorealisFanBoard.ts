import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {SpaceName} from '../../common/boards/SpaceName';
import {SpaceCosts} from './Board';
import {Space} from './Space';
import {BoardBuilder} from './BoardBuilder';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {IGame} from '../IGame';
import {VASTITAS_BOREALIS_NOVA_BONUS_TEMPERATURE_COST} from '../../common/constants';
import {MarsBoard} from './MarsBoard';

export class VastitasBorealisFanBoard extends MarsBoard {
  public static newInstance(gameOptions: GameOptions, rng: Random): VastitasBorealisFanBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const DRAW_CARD = SpaceBonus.DRAW_CARD;
    const HEAT = SpaceBonus.HEAT;
    const TITANIUM = SpaceBonus.TITANIUM;
    const TEMPERATURE = SpaceBonus.TEMPERATURE;

    // y=0
    builder.row((r) => r.land(STEEL, STEEL).land(PLANT).land().land().volcanic(TITANIUM, TITANIUM));
    // y=1
    builder.row((r) => r.land(STEEL, STEEL).land(STEEL).land().land().volcanic(TITANIUM).land(PLANT));
    // y=2
    builder.row((r) => r.land(TITANIUM).land().land().land().land(DRAW_CARD).ocean(PLANT, DRAW_CARD).ocean(PLANT));
    // y=3
    builder.row((r) => r.volcanic(STEEL, TITANIUM).volcanic(STEEL, DRAW_CARD).land(STEEL).ocean(HEAT, HEAT).ocean(HEAT, HEAT).ocean().ocean(PLANT, PLANT).land(STEEL, PLANT));
    // y=4
    builder.row((r) => r.land().land().land().ocean(HEAT, HEAT).land(TEMPERATURE).doNotShuffleLastSpace().land(STEEL).land().land(PLANT).ocean(TITANIUM));
    // y=5
    builder.row((r) => r.land(PLANT).land().land(PLANT).ocean(HEAT, HEAT).land(HEAT, HEAT).land().land(PLANT).land(TITANIUM, PLANT));
    // y=6
    builder.row((r) => r.land(PLANT, PLANT).land().ocean().land().land(STEEL, PLANT).land(PLANT).land(PLANT, PLANT));
    // y=7
    builder.row((r) => r.ocean(PLANT).land().land(DRAW_CARD).land(STEEL).land().land(PLANT, PLANT));
    // y=8
    builder.row((r) => r.ocean(PLANT, PLANT).land().land(PLANT).land(PLANT, PLANT).land(STEEL, PLANT));


    const spaces = builder.build();
    return new VastitasBorealisFanBoard(spaces);
  }

  public override spaceCosts(space: Space, game: IGame): SpaceCosts {
    const costs = super.spaceCosts(space, game);
    if (space.id === SpaceName.VASTITAS_BOREALIS_NORTH_POLE && game.getTemperature() < game.max.temperature) {
      costs.megacredits = VASTITAS_BOREALIS_NOVA_BONUS_TEMPERATURE_COST;
      costs.tr.temperature = 1;
    }
    return costs;
  }
}
