import {BonusCardName} from '@/common/automa/BonusCardName';
import {Tag} from '@/common/cards/Tag';
import {CardResource} from '../CardResource';
import {Color} from '../Color';
import {Resource} from '../Resource';
import {TileType} from '../TileType';
import {SpaceId} from '../Types';
import {SpaceBonus} from '../boards/SpaceBonus';
import {CardName} from '../cards/CardName';
import {ColonyName} from '../colonies/ColonyName';
import {AwardName} from '../ma/AwardName';
import {MilestoneName} from '../ma/MilestoneName';
import {PartyName} from '../turmoil/PartyName';
import {GlobalEventName} from '../turmoil/globalEvents/GlobalEventName';
import {UndergroundResourceToken} from '../underworld/UndergroundResourceToken';
import {LogMessageDataType} from './LogMessageDataType';

export type LogMessageDataAttrs = {
  /** When true for a card, also show the card's tags */
  tags?: boolean,
  /** When true for a card, also show the card's cost */
  cost?: boolean,
  /** When true, don't show the whole list of cards. Show a clickable tooltip. */
  ellipsis?: boolean,
}

type Types = {
  type: LogMessageDataType.STRING,
  value: string,
} | {
  type: LogMessageDataType.RAW_STRING,
  value: string,
} | {
  type: LogMessageDataType.MARKDOWN,
  value: string,
} | {
  type: LogMessageDataType.PLAYER,
  value: Color,
} | {
  type: LogMessageDataType.CARD,
  value: CardName,
} | {
  type: LogMessageDataType.AWARD,
  value: AwardName,
} | {
  type: LogMessageDataType.MILESTONE,
  value: MilestoneName,
} | {
  type: LogMessageDataType.COLONY,
  value: ColonyName,
} | {
  type: LogMessageDataType.PARTY,
  value: PartyName,
} | {
  type: LogMessageDataType.TILE_TYPE,
  value: TileType,
} | {
  type: LogMessageDataType.SPACE_BONUS,
  value: SpaceBonus,
} | {
  type: LogMessageDataType.PARTY,
  value: PartyName,
} | {
  type: LogMessageDataType.GLOBAL_EVENT;
  value: GlobalEventName,
} | {
  type: LogMessageDataType.UNDERGROUND_TOKEN;
  value: UndergroundResourceToken,
} | {
  type: LogMessageDataType.SPACE;
  value: SpaceId,
} | {
  type: LogMessageDataType.CARDS;
  value: ReadonlyArray<CardName>;
} | {
  type: LogMessageDataType.RESOURCE;
  value: Resource;
} | {
  type: LogMessageDataType.PRODUCTION;
  value: Resource;
} | {
  type: LogMessageDataType.CARD_RESOURCE;
  value: CardResource;
} | {
  type: LogMessageDataType.BONUS_CARD;
  value: BonusCardName;
} | {
  type: LogMessageDataType.TAG;
  value: Tag;
};

export type LogMessageData = Types & {
  attrs?: LogMessageDataAttrs;
}
