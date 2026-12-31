import {BoardName} from '@/common/boards/BoardName';
import {BotLimits} from './BotLimits';

/** The games TFMBot can play. */
export const TFMBOT_LIMITS: BotLimits = {
  boards: [BoardName.THARSIS, BoardName.HELLAS, BoardName.ELYSIUM, BoardName.VASTITAS_BOREALIS],
  expansions: ['corpera', 'prelude', 'colonies', 'venus', 'turmoil'],
  excluded: [
    'More than 5 players',
    'World Government Terraforming without Venus Next',
    'Alt. Venus Board',
    'Mandatory Venus Terraforming',
    'Agendas',
    'Initial Draft variant',
    'Milestones and Awards',
    'Randomize board tiles',
    'Merger',
    'Starting Corporations',
    'Starting Preludes',
    'Custom Corporation list',
    'Custom Preludes list',
    'Custom Colonies list',
    'Exclude some cards',
    'Include some cards',
  ],
};
