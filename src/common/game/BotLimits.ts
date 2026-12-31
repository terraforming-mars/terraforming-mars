import {BoardName, boardNameToString} from '@/common/boards/BoardName';
import {Expansion, EXPANSIONS, MODULE_NAMES} from '@/common/cards/GameModule';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {NewGameConfig} from './NewGameConfig';

/** For each setting that a bot may not know, by its name on the create game form, whether a game uses it. */
const SETTINGS = {
  'World Government Terraforming': (config) => config.solarPhaseOption,
  'World Government Terraforming without Venus Next': (config) => config.solarPhaseOption && !config.expansions.venus,
  'Alt. Venus Board': (config) => config.altVenusBoard,
  'Mandatory Venus Terraforming': (config) => config.expansions.venus && config.requiresVenusTrackCompletion,
  'Agendas': (config) => config.politicalAgendasExtension !== 'Standard',
  'Draft variant': (config) => config.draftVariant,
  'Initial Draft variant': (config) => config.initialDraft,
  'Milestones and Awards': (config) => config.randomMA !== RandomMAOptionType.NONE || config.modularMA || config.customMA !== undefined,
  'Randomize board tiles': (config) => config.shuffleMapOption,
  'Merger': (config) => config.twoCorpsVariant,
  'Starting Corporations': (config) => config.startingCorporations !== 2,
  'Starting Preludes': (config) => config.expansions.prelude && config.startingPreludes !== 4,
  'Custom Corporation list': (config) => config.customCorporationsList.length > 0,
  'Custom Preludes list': (config) => config.customPreludes.length > 0,
  'Custom Colonies list': (config) => config.customColoniesList.length > 0,
  'Exclude some cards': (config) => config.bannedCards.length > 0,
  'Include some cards': (config) => config.includedCards.length > 0,
  '63 TR solo mode': (config) => config.soloTR,
  'More than 5 players': (config) => config.players.length > 5,
} as const satisfies Record<string, (config: NewGameConfig) => boolean>;

/** The games a bot can play. */
export type BotLimits = {
  boards: ReadonlyArray<BoardName>;
  expansions: ReadonlyArray<Expansion>;
  /** The settings a game with the bot can't have. */
  excluded: ReadonlyArray<keyof typeof SETTINGS>;
};

/** Returns the names of the settings in `config` that a bot with `limits` can't play with. */
export function settingsOutside(limits: BotLimits, config: NewGameConfig): Array<string> {
  const boards = config.boards.filter((board) => !limits.boards.includes(board));
  const expansions = EXPANSIONS.filter((expansion) => config.expansions[expansion] && !limits.expansions.includes(expansion));
  return [
    ...boards.map(boardNameToString),
    ...expansions.map((expansion) => MODULE_NAMES[expansion]),
    ...limits.excluded.filter((name) => SETTINGS[name](config)),
  ];
}
