/** The body of the `api/profile` response. */
export type ProfileResponse = {
  success: true;
  /** True when this server has Require Login turned on (`AUTH_ENABLED`). */
  requireLoginEnabled: boolean;
  /** The logged-in user, when there is one. */
  _user?: {userid?: string};
};
