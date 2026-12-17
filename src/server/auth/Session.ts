import {DiscordAuthUser, DiscordUser} from '@/server/server/auth/discord';

export type SessionId = string;
export type SessionData = {
  /** The logged-in user. Sessions created before December 2026 hold the whole `DiscordUser`. */
  discordUser: DiscordAuthUser | DiscordUser;
}

export type Session = {
  id: SessionId;
  data: SessionData;
  expirationTimeMillis: number;
}
