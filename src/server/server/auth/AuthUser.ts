/** The parts of a logged-in user kept in a login session. */
export type AuthUser = {
  id: string;
  provider: 'discord';
  /** The name to show for the user. Not an id. */
  name: string;
  /** The user's avatar hash, absent when they have no avatar. */
  avatar?: string;
};
