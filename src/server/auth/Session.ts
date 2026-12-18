import {AuthUser} from '@/server/server/auth/AuthUser';
import {DiscordUser} from '@/server/server/auth/discord';
import {AccountId} from '@/server/server/auth/Account';

export type SessionId = string;
/** The identity of the user logged in to a session, stored in the database with the session. */
export type SessionData = {
  /** The logged-in user. */
  authUser: AuthUser;
  /** The account `authUser` belongs to. Unset when the database doesn't support accounts. */
  accountId?: AccountId;
};

// TODO(kberg): Remove this after 2027-02-01
/** Session data holding the whole Discord profile. */
type LegacySessionData = {
  discordUser: DiscordUser;
};

export type Session = {
  id: SessionId;
  data: SessionData | LegacySessionData;
  expirationTimeMillis: number;
}
