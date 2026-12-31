import {paths} from '@/common/app/paths';
import {LogCursor, LogUpdate} from '@/common/models/LogUpdate';
import {ParticipantId} from '@/common/Types';

let abortController: AbortController | undefined;

/** Fetches the log lines after `cursor`, or the whole log if it's undefined. */
export async function fetchLogs(id: ParticipantId, cursor: LogCursor | undefined): Promise<LogUpdate | undefined> {
  // Aborts any pending request before starting the new one.
  // If the past call is complete, .abort() does nothing.
  abortController?.abort();
  abortController = new AbortController();

  const position = cursor === undefined ? 'from=0' : `from=${cursor.lines}&last=${cursor.timestamp}`;
  const url = `${paths.API_GAME_LOGS}?id=${id}&${position}`;

  try {
    const resp = await fetch(url, {signal: abortController.signal});
    if (!resp.ok) {
      console.error(`error updating messages, response code ${resp.status}`);
      return undefined;
    }
    return await resp.json();
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      // ignore aborted requests
      return undefined;
    }
    console.error('error updating messages, unable to reach server');
    return undefined;
  }
}
