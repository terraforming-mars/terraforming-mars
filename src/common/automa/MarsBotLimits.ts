import {BoardName} from '@/common/boards/BoardName';
import {Expansion} from '@/common/cards/GameModule';

/**
 * The boards a MarsBot game can be created on.
 *
 * `MARSBOT_BOARD_NAMES` lists every map with a MarsBot board, whether or not a game can be created on it yet.
 */
export const MARSBOT_BOARD_CHOICES: ReadonlyArray<BoardName> = [BoardName.THARSIS];

/** The expansions a MarsBot game is played with. */
export const MARSBOT_EXPANSIONS: ReadonlyArray<Expansion> = ['corpera', 'extras'];
