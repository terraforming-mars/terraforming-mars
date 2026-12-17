import {LoginProvider} from '@/common/app/LoginProvider';

const LOGIN_PROVIDERS: ReadonlyArray<LoginProvider> = ['discord', 'google'];

/** The id of one login at one provider, e.g. `discord:123`. Ids from different providers never collide. */
export type AuthUserId = `${LoginProvider}:${string}`;

/**
 * A logged-in user, as their login provider describes them.
 *
 * A person who logs in with two providers is two different `AuthUser`s.
 */
export type AuthUser = {
  id: AuthUserId;
  provider: LoginProvider;
  /** The name to show for the user. Not an id. */
  name: string;
  /** The user's avatar, whose meaning depends on `provider`. For Discord, the avatar hash. For Google, the picture's URL. */
  avatar?: string;
};

/**
 * Builds the id of the user whom `provider` knows as `providerId`.
 *
 * Throws when `providerId` isn't a non-empty string, so a provider's missing id never becomes a shared account.
 */
export function authUserId(provider: LoginProvider, providerId: string): AuthUserId {
  if (typeof providerId !== 'string' || providerId === '') {
    throw new Error(`Invalid ${provider} user id ${providerId}`);
  }
  return `${provider}:${providerId}`;
}

/**
 * Reads a saved user id.
 *
 * A bare id is read as a Discord id.
 */
export function toAuthUserId(value: string): AuthUserId {
  if (/^[0-9]+$/.test(value)) {
    return authUserId('discord', value);
  }
  const colon = value.indexOf(':');
  const provider = colon < 0 ? undefined : LOGIN_PROVIDERS.find((p) => p === value.slice(0, colon));
  if (provider === undefined || colon === value.length - 1) {
    throw new Error('Invalid user id ' + value);
  }
  return authUserId(provider, value.slice(colon + 1));
}

/** The id `provider` uses for the user `id`, or undefined when `id` belongs to another provider. */
export function providerId(id: AuthUserId, provider: LoginProvider): string | undefined {
  const prefix = provider + ':';
  return id.startsWith(prefix) ? id.slice(prefix.length) : undefined;
}

// TODO(kberg): Consider disabling no-undef in ESLint, and typing `env` as `NodeJS.ProcessEnv`.
/** The login providers this server has both a client id and a client secret for, in `env`. */
export function configuredLoginProviders(env: Readonly<Record<string, string | undefined>> = process.env): ReadonlyArray<LoginProvider> {
  const providers: Array<LoginProvider> = [];
  if (env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET) {
    providers.push('discord');
  }
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.push('google');
  }
  return providers;
}
