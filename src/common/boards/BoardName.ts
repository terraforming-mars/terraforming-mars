// eslint-disable-next-line no-restricted-syntax
export enum BoardName {
  THARSIS = 'tharsis',
  HELLAS = 'hellas',
  ELYSIUM = 'elysium',

  UTOPIA_PLANITIA = 'utopia planitia',
  VASTITAS_BOREALIS = 'vastitas borealis nova',
  TERRA_CIMMERIA = 'terra cimmeria nova',
  AMAZONIS_PLANITIA = 'amazonis planitia',

  ARABIA_TERRA = 'arabia terra',
  VASTITAS_BOREALIS_FAN = 'vastitas borealis',
  AMAZONIS_PLANITIA_FAN = 'amazonis p.',
  TERRA_CIMMERIA_FAN = 't. cimmeria',
  HOLLANDIA = 'Hollandia',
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
