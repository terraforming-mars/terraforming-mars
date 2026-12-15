import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardBuilder} from './BoardBuilder';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {MarsBoard} from './MarsBoard';

export class TerraCimmeriaFanBoard extends MarsBoard {
  public static newInstance(gameOptions: GameOptions, rng: Random): TerraCimmeriaFanBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const DRAW_CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const ENERGY = SpaceBonus.ENERGY;

    // y=0
    builder.row((r) => r.ocean().land(PLANT).volcanic(STEEL).land(PLANT, PLANT).ocean(PLANT, PLANT));
    // y=1
    builder.row((r) => r.ocean(TITANIUM, TITANIUM).land().land().land(PLANT).land(PLANT, STEEL).ocean(PLANT));
    // y=2
    builder.row((r) => r.land().land(PLANT).land(ENERGY, ENERGY, ENERGY).land().land(PLANT).land(PLANT).land(PLANT));
    // y=3
    builder.row((r) => r.volcanic(STEEL, STEEL).land(PLANT, PLANT).land().land(ENERGY, ENERGY).land().land().volcanic(DRAW_CARD).land());
    // y=4
    builder.row((r) => r.land().land(PLANT, ENERGY).land(ENERGY, ENERGY).land(STEEL).land(STEEL)
      .land(DRAW_CARD).land().land(STEEL).ocean(DRAW_CARD));
    // y=5
    builder.row((r) => r.volcanic(DRAW_CARD, DRAW_CARD).land().land(TITANIUM).land().land().land(STEEL, STEEL).land().land(STEEL, STEEL));
    // y=6
    builder.row((r) => r.land().land(TITANIUM).land(PLANT).land(PLANT, STEEL, STEEL).land(PLANT, PLANT).land(PLANT).ocean(PLANT, PLANT));
    // y=7
    builder.row((r) => r.ocean(STEEL, STEEL).land(PLANT).land(TITANIUM).land(DRAW_CARD).land(PLANT).ocean(PLANT));
    // y=8
    builder.row((r) => r.ocean(PLANT, PLANT).ocean(PLANT, PLANT).ocean(PLANT, PLANT).land(PLANT).ocean(PLANT, PLANT));


    const spaces = builder.build();
    return new TerraCimmeriaFanBoard(spaces);
  }
}
