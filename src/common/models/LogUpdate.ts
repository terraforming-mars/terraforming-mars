import {LogMessage} from '@/common/logs/LogMessage';

/** The end of a client's copy of the game log. */
export type LogCursor = {
  /** The number of lines in the game's log, including private lines the client can't see. */
  lines: number;
  /** The timestamp of the final line. Used to detect an undo. */
  timestamp: number;
};

/**
 * The lines missing from a client's copy of the game log.
 *
 * Line numbers count every line in the game's log, including private lines this client can't see.
 */
export type LogUpdate = {
  /** The line number `messages` starts at. When 0, `messages` replaces the client's whole copy. */
  from: number;
  messages: ReadonlyArray<LogMessage>;
  /** Undefined when the log is empty. */
  cursor: LogCursor | undefined;
};
