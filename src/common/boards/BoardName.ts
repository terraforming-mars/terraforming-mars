// eslint-disable-next-line no-restricted-syntax
export enum BoardName {
  THARSIS = 'Tharsis',
  HELLAS = 'Hellas',
  ELYSIUM = 'Elysium',

  UTOPIA_PLANITIA = 'Utopia Planitia',
  VASTITAS_BOREALIS = 'Vastitas Borealis',
  TERRA_CIMMERIA = 'Terra Cimmeria',
  AMAZONIS_PLANITIA = 'Amazonis Planitia',

  ARABIA_TERRA = 'Arabia Terra',
  VASTITAS_BOREALIS_FAN = 'Vastitas Borealis Fan',
  AMAZONIS_PLANITIA_FAN = 'Amazonis Planitia Fan',
  TERRA_CIMMERIA_FAN = 'Terra Cimmeria Fan',
  HOLLANDIA = 'Hollandia',
}

// When renaming a board, add the old name here so saved games and settings still load.
// Never give a board a name that was ever used before; it can't be told apart from the old one.
const BOARD_RENAMES = new Map<string, BoardName>([
  ['vastitas borealis novus', BoardName.VASTITAS_BOREALIS],
  ['terra cimmeria novus', BoardName.TERRA_CIMMERIA],
  ['vastitas borealis nova', BoardName.VASTITAS_BOREALIS],
  ['terra cimmeria nova', BoardName.TERRA_CIMMERIA],
  ['vastitas borealis', BoardName.VASTITAS_BOREALIS_FAN],
  ['amazonis p.', BoardName.AMAZONIS_PLANITIA_FAN],
  ['t. cimmeria', BoardName.TERRA_CIMMERIA_FAN],
  ['tharsis', BoardName.THARSIS],
  ['hellas', BoardName.HELLAS],
  ['elysium', BoardName.ELYSIUM],
  ['utopia planitia', BoardName.UTOPIA_PLANITIA],
  ['amazonis planitia', BoardName.AMAZONIS_PLANITIA],
  ['arabia terra', BoardName.ARABIA_TERRA],
]);

/** The current `BoardName` for `name`, which may be a board's former name. */
export function normalizeBoardName(name: string): BoardName {
  return BOARD_RENAMES.get(name) ?? name as BoardName;
}

// BoardName values are stored in saved games, so display names live here instead.
const TO_STRING_MAP = {
  [BoardName.THARSIS]: 'Tharsis',
  [BoardName.HELLAS]: 'Hellas',
  [BoardName.ELYSIUM]: 'Elysium',
  [BoardName.UTOPIA_PLANITIA]: 'Utopia Planitia',
  [BoardName.VASTITAS_BOREALIS]: 'Vastitas Borealis',
  [BoardName.TERRA_CIMMERIA]: 'Terra Cimmeria',
  [BoardName.AMAZONIS_PLANITIA]: 'Amazonis Planitia',
  [BoardName.ARABIA_TERRA]: 'Arabia Terra',
  [BoardName.VASTITAS_BOREALIS_FAN]: 'Vastitas Borealis (🪭)',
  [BoardName.AMAZONIS_PLANITIA_FAN]: 'Amazonis Planitia (🪭)',
  [BoardName.TERRA_CIMMERIA_FAN]: 'Terra Cimmeria (🪭)',
  [BoardName.HOLLANDIA]: 'Hollandia',
} satisfies Record<BoardName, string>;

/** The untranslated name shown for `boardName`. */
export function boardNameToString(boardName: BoardName): string {
  return TO_STRING_MAP[boardName];
}
