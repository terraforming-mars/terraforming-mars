import {LogMessage} from '@/common/logs/LogMessage';
import {LogCursor, LogUpdate} from '@/common/models/LogUpdate';
import {ParticipantId} from '@/common/Types';

/**
 * The client's copy of a game's log, as one participant sees it.
 *
 * It outlives the component showing it, so moving between screens doesn't download the log again.
 */
export class ClientLog {
  private static current: ClientLog | undefined;

  public messages: Array<LogMessage> = [];
  /** Undefined when the log is empty. */
  public cursor: LogCursor | undefined = undefined;

  private constructor(public readonly id: ParticipantId) {}

  /** Returns the log for `id`. Only one is kept, so one participant never sees another's private messages. */
  public static for(id: ParticipantId): ClientLog {
    if (this.current?.id !== id) {
      this.current = new ClientLog(id);
    }
    return this.current;
  }

  /** Applies `update`, ignoring one that doesn't start where this log ends. Returns true if the messages changed. */
  public apply(update: LogUpdate): boolean {
    if (update.from !== 0 && update.from !== this.cursor?.lines) {
      return false;
    }
    this.cursor = update.cursor;
    if (update.from === 0) {
      this.messages = [...update.messages];
      return true;
    }
    this.messages.push(...update.messages);
    return update.messages.length > 0;
  }
}
