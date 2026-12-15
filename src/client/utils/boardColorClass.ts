import {BoardName} from '@/common/boards/BoardName';

/*
 * CSS class coloring each board's hexagon.
 *
 * Boards without one get an uncolored hexagon.
 */
const COLOR_CLASSES: Partial<Record<BoardName, string>> = {
  [BoardName.THARSIS]: 'create-game-tharsis',
  [BoardName.HELLAS]: 'create-game-hellas',
  [BoardName.ELYSIUM]: 'create-game-elysium',
  [BoardName.UTOPIA_PLANITIA]: 'create-game-utopia-planitia',
  [BoardName.VASTITAS_BOREALIS]: 'create-game-vastitas-borealis',
  [BoardName.AMAZONIS_PLANITIA]: 'create-game-amazonis-planitia',
  [BoardName.TERRA_CIMMERIA]: 'create-game-terra-cimmeria',
};

/** CSS class coloring `boardName`'s hexagon, or empty for an uncolored one. */
export function boardColorClass(boardName: BoardName): string {
  return COLOR_CLASSES[boardName] ?? '';
}

/* CSS classes styling each board's label in the game setup summary. */
const GAME_SETUP_CLASSES: Record<BoardName, string> = {
  [BoardName.THARSIS]: 'game-config board-tharsis map',
  [BoardName.HELLAS]: 'game-config board-hellas map',
  [BoardName.ELYSIUM]: 'game-config board-elysium map',
  [BoardName.UTOPIA_PLANITIA]: 'game-config board-utopia-planitia map',
  [BoardName.VASTITAS_BOREALIS]: 'game-config board-vastitas-borealis map',
  [BoardName.TERRA_CIMMERIA]: 'game-config board-terra-cimmeria map',
  [BoardName.AMAZONIS_PLANITIA_FAN]: 'game-config board-amazonis-planitia-fan map',
  [BoardName.ARABIA_TERRA]: 'game-config board-arabia-terra map',
  [BoardName.VASTITAS_BOREALIS_FAN]: 'game-config board-vastitas-borealis-fan map',
  [BoardName.TERRA_CIMMERIA_FAN]: 'game-config board-terra-cimmeria-fan map',
  [BoardName.HOLLANDIA]: 'game-config board-hollandia map',
  [BoardName.AMAZONIS_PLANITIA]: 'game-config board-amazonis-planitia map',
};

/** CSS classes styling `boardName`'s label in the game setup summary. */
export function gameSetupBoardClass(boardName: BoardName): string {
  return GAME_SETUP_CLASSES[boardName];
}
