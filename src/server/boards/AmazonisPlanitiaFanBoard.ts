import {SpaceBonus} from '../../common/boards/SpaceBonus';
import {BoardBuilder} from './BoardBuilder';
import {Random} from '../../common/utils/Random';
import {GameOptions} from '../game/GameOptions';
import {MarsBoard} from './MarsBoard';

export class AmazonisPlanitiaFanBoard extends MarsBoard {
  public static newInstance(gameOptions: GameOptions, rng: Random): AmazonisPlanitiaFanBoard {
    const builder = new BoardBuilder(gameOptions, rng);

    const PLANT = SpaceBonus.PLANT;
    const STEEL = SpaceBonus.STEEL;
    const DRAW_CARD = SpaceBonus.DRAW_CARD;
    const TITANIUM = SpaceBonus.TITANIUM;
    const MICROBE = SpaceBonus.MICROBE;
    const ANIMAL = SpaceBonus.ANIMAL;
    const HEAT = SpaceBonus.HEAT;

    // y=0
    builder.row((r) => r.land().ocean(PLANT).land(PLANT, PLANT, PLANT).land(MICROBE).land(ANIMAL));
    // y=1
    builder.row((r) => r.ocean(TITANIUM).volcanic(MICROBE, MICROBE).land().land().ocean(DRAW_CARD, DRAW_CARD).ocean());
    // y=2
    builder.row((r) => r.land(PLANT, PLANT).land(STEEL, PLANT).land(STEEL, HEAT).land(HEAT, PLANT).land(ANIMAL).land().land(MICROBE));
    // y=3
    builder.row((r) => r.land().ocean(PLANT).land().land(PLANT).land(HEAT, PLANT).land(STEEL).land(PLANT).ocean(STEEL, PLANT));
    // y=4
    builder.row((r) => r.land(PLANT).land(PLANT).land().land(HEAT, HEAT).restricted().doNotShuffleLastSpace()
      .land(HEAT, HEAT).volcanic(PLANT, PLANT).land().land(TITANIUM, TITANIUM));
    // y=5
    builder.row((r) => r.ocean(PLANT, PLANT).land(PLANT).land(STEEL).land(HEAT, PLANT).land(PLANT).volcanic(DRAW_CARD).land().ocean(PLANT));
    // y=6
    builder.row((r) => r.ocean(PLANT).land().land(MICROBE).volcanic(HEAT, PLANT).land().land(PLANT, PLANT).ocean(PLANT, PLANT));
    // y=7
    builder.row((r) => r.land(TITANIUM).ocean(PLANT).land(STEEL).land().land(ANIMAL).land(PLANT));
    // y=8
    builder.row((r) => r.land().land(DRAW_CARD).land(STEEL).ocean(PLANT).land(STEEL, STEEL));


    const spaces = builder.build();
    return new AmazonisPlanitiaFanBoard(spaces);
  }
}
