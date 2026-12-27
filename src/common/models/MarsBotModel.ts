import {DifficultyLevel, TrackAction, CubeType} from '../automa/AutomaTypes';
import {Tag} from '../cards/Tag';
import {CardName} from '../cards/CardName';

export type MarsBotTrackModel = {
  tags: ReadonlyArray<Tag>;
  position: number;
  layout?: ReadonlyArray<TrackAction | undefined>;
};

/** What MarsBot has beyond the `PublicPlayerModel` that holds it. */
export type MarsBotModel = {
  difficulty: DifficultyLevel;
  tracks: ReadonlyArray<MarsBotTrackModel>;
  actionDeckSize: number;
  bonusDeckSize: number;
  instantWin: boolean;
  corpName?: CardName;
  corpDescription?: string;
  trackCubes?: ReadonlyArray<{trackIndex: number, position: number, cubeType: CubeType}>;
  mcPerVP?: number;
  mcVP?: number;
};
