import {CardName} from '../../../common/cards/CardName';
import {ModuleManifest} from '../ModuleManifest';
import {DeltaProject} from './DeltaProject';
import {StormSurgeBarrier} from '@/server/cards/delta/StormSurgeBarrier';
import {DynamicOceanBarrier} from '@/server/cards/delta/DynamicOceanBarrier';
import {DutchMountains} from '@/server/cards/delta/DutchMountains';

export const DELTA_PROJECT_CARD_MANIFEST = new ModuleManifest({
  module: 'deltaProject',
  projectCards: {
    [CardName.STORM_SURGE_BARRIER]: {Factory: StormSurgeBarrier},
    [CardName.DYNAMIC_OCEAN_BARRIER]: {Factory: DynamicOceanBarrier},
    [CardName.DUTCH_MOUNTAINS]: {Factory: DutchMountains},
  },
  preludeCards: {
    [CardName.DELTA_PROJECT]: {Factory: DeltaProject},
  },
});
