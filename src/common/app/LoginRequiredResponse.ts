import {SpectatorId} from '@/common/Types';

/** The body of a refused player page in a game that requires login. */
export type LoginRequiredResponse = {
  /** The game's spectator id, so the client can show the spectator page instead. */
  spectatorId: SpectatorId;
};
