import {CardName} from '@/common/cards/CardName';
import {ModuleManifest} from '@/server/cards/ModuleManifest';
import {FloydContinuum} from '@/server/cards/extras/FloydContinuum';
import {NewHolland} from '@/server/cards/extras/NewHolland';
import {PolderTechDutch} from '@/server/cards/extras/PolderTechDutch';
import {QuantumResearch} from '@/server/cards/extras/QuantumResearch';

export const EXTRAS_CARD_MANIFEST = new ModuleManifest({
  module: 'extras',
  projectCards: {
    // Dutch Open
    [CardName.FLOYD_CONTINUUM]: {Factory: FloydContinuum},
    [CardName.NEW_HOLLAND]: {Factory: NewHolland},
    [CardName.QUANTUM_RESEARCH]: {Factory: QuantumResearch},
  },
  corporationCards: {
    // Dutch Open
    [CardName.POLDERTECH_DUTCH]: {Factory: PolderTechDutch},
  },
});
