import {Tag} from '@/common/cards/Tag';
import {TrackDefinition} from '@/common/automa/AutomaTypes';
import {IMarsBot} from '@/server/automa/IMarsBot';
import {MarsBot} from '@/server/automa/MarsBot';
import {MarsBotBoard} from '@/server/automa/MarsBotBoard';
import {THARSIS_MARSBOT_BOARD} from '@/server/automa/boards/TharsisMarsBot';

type FakeMarsBotOptions = Partial<IMarsBot & {tracks: ReadonlyArray<TrackDefinition>}>;

/**
 * Creates a bot with a board, plus any other field `options` sets, the way testGame() takes options.
 *
 * `tracks` picks the board, Tharsis by default. Most milestone and award overrides read only the board.
 */
export function fakeMarsBot(options: FakeMarsBotOptions = {}): IMarsBot {
  const {tracks = THARSIS_MARSBOT_BOARD, ...fields} = options;
  return {
    marsBotBoard: new MarsBotBoard(tracks),
    breakTie: MarsBot.prototype.breakTie,
    corpVictoryPoints: () => 0,
    ...fields,
  } as unknown as IMarsBot;
}

/** Moves the marker of the track that carries `tag` to space `position`. */
export function setTrack(marsBot: IMarsBot, tag: Tag, position: number): void {
  const index = marsBot.marsBotBoard.tagToTrack[tag];
  if (index === undefined) {
    throw new Error(`No track carries ${tag}`);
  }
  marsBot.marsBotBoard.tracks[index].position = position;
}

/** Moves the marker of every track, Venus included, to space `position`. */
export function setAllTracks(marsBot: IMarsBot, position: number): void {
  for (const track of marsBot.marsBotBoard.tracks) {
    track.position = position;
  }
}
