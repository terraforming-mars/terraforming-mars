import {BoardName} from '@/common/boards/BoardName';
import {Expansion} from '@/common/cards/GameModule';
import {BotLimits} from '@/common/game/BotLimits';

/**
 * The boards a MarsBot game can be created on.
 *
 * `MARSBOT_BOARD_NAMES` lists every map with a MarsBot board, whether or not a game can be created on it yet.
 */
export const MARSBOT_BOARD_CHOICES: ReadonlyArray<BoardName> = [BoardName.THARSIS];

/** The expansions a MarsBot game can be played with. */
export const MARSBOT_EXPANSIONS: ReadonlyArray<Expansion> = ['corpera'];

/** The games MarsBot can play. */
export const MARSBOT_LIMITS: BotLimits = {
  boards: MARSBOT_BOARD_CHOICES,
  expansions: MARSBOT_EXPANSIONS,
  excluded: [
    'World Government Terraforming', // The Government Intervention card replaces it.
    // The alternate Venus board's bonuses and the agendas would ask MarsBot to choose.
    'Alt. Venus Board',
    'Agendas',
    'Draft variant',
    'Initial Draft variant',
    'Milestones and Awards',
    'Merger',
    '63 TR solo mode',
  ],
};
