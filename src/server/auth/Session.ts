import {AuthUser} from '@/server/server/auth/AuthUser';
import {DiscordUser} from '@/server/server/auth/discord';

export type SessionId = string;
export type SessionData = {
  /** The logged-in user. */
  authUser: AuthUser;
} | LegacySessionData;

// TODO(kberg): Remove this after 2027-02-01
/** Session data holding the whole Discord profile. */
type LegacySessionData = {
  discordUser: DiscordUser;
};

export type Session = {
  id: SessionId;
  data: SessionData;
  expirationTimeMillis: number;
}
