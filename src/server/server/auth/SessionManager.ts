import {AuthUser} from '@/server/server/auth/AuthUser';
import {AccountId} from '@/server/server/auth/Account';
import {toDiscordAuthUser} from '@/server/server/auth/discord';
import {Session, SessionData, SessionId} from '../../auth/Session';
import {v4 as uuidv4} from 'uuid';
import {Clock} from '../../../common/Timer';
import {IDatabase} from '../../database/IDatabase';
import {Database} from '../../database/Database';
import {durationToMilliseconds} from '../../utils/durations';

export interface ISessionManager {
  initialize(): Promise<void>;
  create(authUser: AuthUser, accountId?: AccountId): Promise<SessionId>;
  /** Fetches who is logged in to the session `sessionid`, or undefined when there is none or it has expired. */
  get(sessionid: SessionId): SessionData | undefined;
  expire(sessionid: SessionId): Promise<void>;
  sessionIds(): ReadonlyArray<SessionId>;
}

const DEFAULT_EXPIRATION_TIME = durationToMilliseconds(process.env.SESSION_DURATION || '30m');

export class SessionManager implements ISessionManager {
  private static instance: ISessionManager;

  public static getInstance(): ISessionManager {
    if (!this.instance) {
      this.instance = new SessionManager();
    }
    return this.instance;
  }

  private sessions: Map<SessionId, Session> = new Map();
  private initialized: boolean;
  private clock: Clock;
  private database: IDatabase;
  private expirationTimeMillis: number;

  public constructor(
    clock: Clock = new Clock(),
    database: IDatabase = Database.getInstance(),
    expirationTimeMillis = DEFAULT_EXPIRATION_TIME) {
    this.clock = clock;
    this.database = database;
    this.expirationTimeMillis = expirationTimeMillis;
    this.initialized = false;
  }

  public async initialize(): Promise<void> {
    if (this.initialized) {
      // It's probably safe to have something more sophisticated, like
      // empty the map first. But then it's not 'initialize', it's
      // 'reload'.
      throw new Error('Session manager already initialized');
    }
    try {
      const sessions = await(this.database.getSessions());
      this.initialized = true;
      for (const session of sessions) {
        this.sessions.set(session.id, session);
      }
      console.log('initialized session manager with ' + this.sessions.size + ' sessions.');
    } catch (e) {
      console.error('Cannot load sessions: ', e);
      throw e;
    }
  }

  async create(authUser: AuthUser, accountId?: AccountId): Promise<SessionId> {
    const sessionid = uuidv4();
    const session: Session = {
      id: sessionid,
      data: accountId === undefined ? {authUser} : {authUser, accountId},
      expirationTimeMillis: this.clock.now() + this.expirationTimeMillis,
    };

    await this.database.createSession(session);
    this.sessions.set(sessionid, session);
    return Promise.resolve(sessionid);
  }

  get(sessionid: SessionId): SessionData | undefined {
    const session = this.sessions.get(sessionid);

    if (session !== undefined) {
      if (this.clock.now() < session.expirationTimeMillis) {
        const data = session.data;
        return 'authUser' in data ? data : {authUser: toDiscordAuthUser(data.discordUser)};
      } else {
        // Not awaiting this since it doesn't need to be immediate.
        this.expire(sessionid);
      }
    }
    return undefined;
  }

  async expire(sessionid: SessionId): Promise<void> {
    this.sessions.delete(sessionid);
    await this.database.deleteSession(sessionid);
  }

  sessionIds(): ReadonlyArray<SessionId> {
    return Array.from(this.sessions.keys());
  }
}
