import * as json_constants from '@/client/components/create/json';
import {Expansion} from '@/common/cards/GameModule';
import {JSONObject, JSONValue} from '../../../common/Types';
import {CreateGameModel} from './CreateGameModel';
import {PLAYER_COLORS} from '@/common/Color';
import {AutomaOptions, NewPlayerModel} from '@/common/game/NewGameConfig';
import {CardName} from '@/common/cards/CardName';
import {cast, isObject} from '@/common/utils/utils';
import {CARD_RENAMES} from '@/common/cards/CardRenames';
import {sanitizeEscapeVelocityOptions} from '@/common/game/escapeVelocity';
import {BoardName, normalizeBoardName} from '@/common/boards/BoardName';
import {RandomBoardOption} from '@/common/boards/RandomBoardOption';
import {boardOptions} from '@/common/boards/randomBoardOptions';
import {fromGameOptions, toGameOptions} from './goals/conversions';
import {RandomMAOptionType} from '@/common/ma/RandomMAOptionType';
import {CustomMA} from '@/common/ma/CustomMA';
import {isShowVP, showVPFromLegacy} from '@/common/game/ShowVP';

function safeBoolean(val: JSONValue): boolean {
  if (typeof val === 'boolean') {
    return val;
  }
  throw new Error(`${val} is not boolean`);
}

function safeString(val: JSONValue): string {
  if (typeof val === 'string') {
    return val;
  }
  throw new Error(`${val} is not string`);
}
/** The customMA, which comes from untrusted JSON, or undefined when it's absent. */
function safeCustomMA(val: JSONValue | undefined): CustomMA | undefined {
  if (val === undefined || val === null) {
    return undefined;
  }
  const isNames = (names: JSONValue | undefined) => Array.isArray(names) && names.every((name) => typeof name === 'string');
  if (typeof val !== 'object' || Array.isArray(val) || !isNames(val.milestones) || !isNames(val.awards)) {
    throw new Error('customMA must have milestones and awards arrays of names');
  }
  return val as unknown as CustomMA;
}

export class JSONProcessor {
  public model: CreateGameModel;
  public warnings: Array<string>;
  public solarPhaseOption: boolean = false;
  public bannedCards: Array<CardName> = [];
  public includedCards: Array<CardName> = [];

  constructor(model: CreateGameModel) {
    this.model = model;
    this.warnings = [];
  }

  public applyJSON(json: JSONObject) {
    json = JSON.parse(JSON.stringify(json)); // Make a copy so as to not change the original data.

    const players = cast(json['players'], Array<NewPlayerModel>);
    const validationErrors = this.validatePlayers(players);
    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join('\n'));
    }

    if (json.randomMA !== undefined && !Object.values(RandomMAOptionType).includes(json.randomMA as RandomMAOptionType)) {
      throw new Error('Unknown milestone/award type: ' + json.randomMA);
    }

    // Older settings have the boolean showOtherPlayersVP instead of showVP.
    if (json.showVP !== undefined) {
      if (!isShowVP(json.showVP)) {
        throw new Error('Unknown showVP value: ' + json.showVP);
      }
    } else if (json.showOtherPlayersVP !== undefined) {
      json.showVP = showVPFromLegacy(safeBoolean(json.showOtherPlayersVP));
    }

    if (json.corporationsDraft !== undefined) {
      this.warnings.push('Corporations draft is no longer available. Future versions might just raise an error, so edit your JSON file.');
    }

    // Ensures that outdated array fields are still applied.
    function initializeArrayFieldWithBackup(oldFieldName: string, newFieldName: string) {
      const oldValue = json[oldFieldName];
      const newValue = json[newFieldName];

      if (newValue === undefined || cast(newValue, Array).length === 0) {
        json[newFieldName] = oldValue || [];
      }
    }
    initializeArrayFieldWithBackup(json_constants.OLD_CUSTOM_CORPORATIONS, json_constants.CUSTOM_CORPORATIONS);
    initializeArrayFieldWithBackup(json_constants.OLD_CUSTOM_COLONIES, json_constants.CUSTOM_COLONIES);
    initializeArrayFieldWithBackup(json_constants.OLD_BANNED_CARDS, json_constants.BANNED_CARDS);
    const ev = json.escapeVelocity as JSONObject;
    if (isObject(ev)) {
      const options = sanitizeEscapeVelocityOptions(ev);
      json.escapeVelocityMode = true;
      json.escapeVelocityBonusSeconds = options.bonusSectionsPerAction;
      json.escapeVelocityPenalty = options.penaltyVPPerPeriod;
      json.escapeVelocityPeriod = options.penaltyPeriodMinutes;
      json.escapeVelocityThreshold = options.thresholdMinutes;
    }

    function set<T>(field: string): Array<T> {
      return cast(json[field] ?? [], Array) as Array<T>;
    }

    this.bannedCards = set(json_constants.BANNED_CARDS);
    this.includedCards = set(json_constants.INCLUDED_CARDS);

    this.model.playersCount = players.length;
    this.model.automa = (json.automa as Partial<AutomaOptions> | undefined)?.enabled === true;

    const oldExpansionFields: Partial<Record<Expansion, string>> = {
      corpera: json_constants.CORPORATEERA,
      promo: json_constants.PROMOCARDSOPTION,
      venus: json_constants.VENUSNEXT,
      colonies: json_constants.COLONIES,
      prelude: json_constants.PRELUDE,
      prelude2: json_constants.PRELUDE2EXPANSION,
      turmoil: json_constants.TURMOIL,
      community: json_constants.COMMUNITYCARDSOPTION,
      ares: json_constants.ARESEXTENSION,
      moon: json_constants.MOONEXPANSION,
      pathfinders: json_constants.PATHFINDERSEXPANSION,
      ceo: json_constants.CEOEXTENSION,
      starwars: json_constants.STARWARSEXPANSION,
      underworld: json_constants.UNDERWORLDEXPANSION,
      deltaProject: json_constants.DELTA_PROJECT_EXPANSION,
    } as const;
    for (const expansion of Object.keys(oldExpansionFields)) {
      const x = oldExpansionFields[expansion as Expansion];
      if (x === undefined) {
        continue;
      }
      const val = json[x];
      if (typeof(val) === 'boolean') {
        this.model.expansions[expansion as Expansion] = val;
      }
    }

    // Capture the solar phase option since several of the other results will change
    // it via the watch mechanism.
    this.solarPhaseOption = safeBoolean(json.solarPhaseOption);

    // Older settings have a single `board`, which may be a random option.
    if (json.board !== undefined && json.boards === undefined) {
      const board = json.board as BoardName | RandomBoardOption;
      json.boards = board === RandomBoardOption.OFFICIAL || board === RandomBoardOption.ALL ?
        boardOptions(board) :
        [board];
    }
    if (Array.isArray(json.boards)) {
      json.boards = json.boards.map((value) => {
        const name = safeString(value);
        const board = normalizeBoardName(name);
        if (board !== name) {
          this.warnings.push(`Old board name '${name}' in boards; use '${board}'`);
        } else if (!Object.values(BoardName).includes(board)) {
          this.warnings.push(`Unknown board name '${name}' in boards`);
        }
        return board;
      }).filter((board) => Object.values(BoardName).includes(board));
      if (json.boards.length === 0) {
        json.boards = [BoardName.THARSIS];
      }
    }

    const ignoredFields = [
      // Instead of ignoring these fields, let them pass through to the model.
      // json_constants.CUSTOM_CORPORATIONS,
      // json_constants.CUSTOM_COLONIES,
      // json_constants.CUSTOM_PRELUDES,
      // json_constants.BANNED_CARDS,
      // json_constants.INCLUDED_CARDS,
      json_constants.OLD_BANNED_CARDS,
      json_constants.OLD_CUSTOM_COLONIES,
      json_constants.OLD_CUSTOM_CORPORATIONS,
      ...Object.values(oldExpansionFields),
      'board',
      'escapeVelocity',
      'players',
      'showOtherPlayersVP',
      'solarPhaseOption',
      'constants',
      'automa',
      // Converted to goals, below.
      'randomMA',
      'modularMA',
      'includeFanMA',
      'customMA'];
    for (const k in json) {
      if (ignoredFields.includes(k)) {
        continue;
      }
      if (k in this.model) {
        // This is safe because of the in check, above.
        Object.assign(this.model, {[k]: json[k]});
      } else {
        this.warnings.push('Unknown property: ' + k);
      }
    }

    for (let i = 0; i < players.length; i++) {
      this.model.players[i] = players[i];
    }

    // Settings without some of the milestones and awards options keep the form's.
    const current = toGameOptions(this.model.goals);
    this.model.goals = fromGameOptions({
      randomMA: (json.randomMA as RandomMAOptionType | undefined) ?? current.randomMA,
      modularMA: json.modularMA === undefined ? current.modularMA : safeBoolean(json.modularMA),
      includeFanMA: json.includeFanMA === undefined ? current.includeFanMA : safeBoolean(json.includeFanMA),
      customMA: safeCustomMA(json.customMA) ?? current.customMA,
    });

    this.validateCardNames('customCorporations', this.model.customCorporations);
    this.validateCardNames('customPreludes', this.model.customPreludes);
    this.validateCardNames('customCeos', this.model.customCeos);
    this.validateCardNames('bannedCards', this.bannedCards);
    this.validateCardNames('includedCards', this.includedCards);
  }

  private validateCardNames(fieldLabel: string, names: ReadonlyArray<CardName>): void {
    const validNames = new Set<string>(Object.values(CardName));
    for (const name of names) {
      if (!validNames.has(name)) {
        const canonical = CARD_RENAMES.get(name);
        if (canonical !== undefined) {
          this.warnings.push(`Old card name '${name}' in ${fieldLabel}; use '${canonical}'`);
        } else {
          this.warnings.push(`Unknown card name '${name}' in ${fieldLabel}`);
        }
      }
    }
  }

  private validatePlayers(players: Array<NewPlayerModel>): Array<string> {
    const errors = [];

    // Ensure colors are valid and distinct
    const colors = new Set(players.map((p) => p.color));
    for (const color of colors) {
      if (!(PLAYER_COLORS as ReadonlyArray<string>).includes(color)) {
        errors.push(color + ' is not a color');
      }
    }
    if (colors.size !== players.length) {
      errors.push('Colors are duplicated');
    }
    return errors;
  }
}
