import {DEFAULT_URL_ROOT} from '../../../common/constants';

export type DiscordId = string;

export type DiscordUser = {
  id: DiscordId // the user's id identity
  username: string // the user's username, not unique across the platform identify
  discriminator: string // the user's Discord-tag identify
  global_name?: string | null // the user's display name, if it is set. For bots, this is the application name identify
  avatar?: string | null // the user's avatar hash identify
  bot?: boolean // whether the user belongs to an OAuth2 application identify
  system?: boolean // whether the user is an Official Discord System user (part of the urgent message system) identify
  mfa_enabled?: boolean // whether the user has two factor enabled on their account identify
  banner?: string // the user's banner hash identify
  accent_color?: number // the user's banner color encoded as an number representation of hexadecimal color code identify
  locale?: string // the user's chosen language option identify
  verified?: boolean // whether the email on this account has been verified email
  email?: string // the user's email email
  flags?: number // the flags on a user's account identify
  premium_type?: number // the type of Nitro subscription on a user's account identify
  public_flags?: number // the public flags on a user's account identify
  avatar_decoration_data?: Record<string, unknown> // data for the user's avatar decoration
};

/** The parts of a Discord user kept in a login session. */
export type DiscordAuthUser = {
  id: DiscordId;
  provider: 'discord';
  /** The user's Discord display name, or their username when they have none. */
  name: string;
  /** The user's avatar hash, absent when they have no avatar. */
  avatar?: string;
};

/** Keeps only the parts of `user` that a login session needs. */
export function toDiscordAuthUser(user: DiscordUser): DiscordAuthUser {
  const authUser: DiscordAuthUser = {
    id: user.id,
    provider: 'discord',
    name: user.global_name ?? user.username,
  };
  if (user.avatar) {
    authUser.avatar = user.avatar;
  }
  return authUser;
}

// TODO(kberg): Remove this after 2027-02-01
/** Reads the Discord user saved in a login session, which may be the whole `DiscordUser`. */
export function parseStoredDiscordUser(stored: DiscordAuthUser | DiscordUser): DiscordAuthUser {
  if ('name' in stored) {
    return stored;
  }
  return toDiscordAuthUser(stored);
}

const URL_ROOT = process.env.URL_ROOT || DEFAULT_URL_ROOT;
const REDIRECT_URI = `${URL_ROOT}/auth/discord/callback`;

/** Builds the URL of Discord's login page, which sends the user back to this server's callback with `state`. */
export function discordAuthorizeUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env['DISCORD_CLIENT_ID'] || '',
    response_type: 'code',
    scope: 'identify',
    redirect_uri: REDIRECT_URI,
    state,
  });
  return 'https://discord.com/oauth2/authorize?' + params.toString();
}

export async function getDiscordUser(code: string): Promise<DiscordUser> {
  const data = {
    client_id: process.env['DISCORD_CLIENT_ID'] || '',
    client_secret: process.env['DISCORD_CLIENT_SECRET'] || '',
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
    code: code,
    scope: 'identify',
  };

  const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    body: new URLSearchParams(data),
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  const tokenData: TokenData = await tokenResponse.json();

  if (tokenResponse.ok === false) {
    console.error(tokenResponse.status);
    console.error(tokenResponse.statusText);
    console.error('Error fetching auth token: ' + tokenResponse.statusText);
    {
      function sanitize(str: string): string {
        return str.length === 0 ? 'EMPTY' : 'REDACTED';
      }
      const sanitized = {
        ...data,
        client_id: sanitize(data.client_id),
        client_secret: sanitize(data.client_secret),
        code: sanitize(data.code),
      };
      console.log(sanitized);
    }

    throw new Error(`${tokenResponse.status} - for URL root ${URL_ROOT}`);
  }

  const userResponse = await fetch('https://discord.com/api/users/@me', {
    headers: {
      authorization: `${tokenData.token_type} ${tokenData.access_token}`,
    },
  });

  if (userResponse.ok === false) {
    console.error(userResponse.status);
    console.error(userResponse.statusText);
    console.error('Error fetching user: ' + userResponse.statusText);
    throw new Error(`Fetching user: ${userResponse.status}`);
  }

  const discordUser = await userResponse.json();

  return discordUser;
}

type TokenData = {
  access_token: string,
  expires_in: number,
  refresh_token: string,
  scope: string,
  token_type: string,
}
