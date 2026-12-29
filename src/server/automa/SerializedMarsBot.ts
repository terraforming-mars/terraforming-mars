import {BonusCardName} from '@/common/automa/BonusCardName';
import {CardName} from '@/common/cards/CardName';
import {ColonyName} from '@/common/colonies/ColonyName';
import {SpaceId} from '@/common/Types';
import {SerializedDeck} from '@/server/cards/SerializedDeck';
import {SerializedPlayer} from '@/server/SerializedPlayer';

export type SerializedMarsBot = {
  /** How far each track has advanced, in board order. */
  trackPositions: Array<number>;
  /** The spaces each track regressed from and has not advanced back onto, in board order. */
  trackRegressedPositions: Array<Array<number>>;
  megacredits: number;
  floaters: number;
  actionDeckCardNames: Array<BonusCardName | CardName>;
  destroyedBonusCards: number;
  bonusDeck: SerializedDeck<BonusCardName | CardName>;
  playedProjectCardNames: Array<CardName>;
  corpSpecificState: Record<string, number>;
  markerSpaceIds: Array<SpaceId>;
  neuralInstanceSpaceId: SpaceId | undefined;
  shippingBoard: Partial<Record<ColonyName, number>>;
  temperatureRaises: number;
  firstTurnCheckedGeneration: number;
  corpId: CardName | undefined;
  /** The cubes the tracks have reached, by `MarsBotCorpTrackCubes.key`. */
  triggeredCubePositions: Array<string>;
  /** MarsBot's player, which isn't in `SerializedGame.players`. */
  player: SerializedPlayer;
};
