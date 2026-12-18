import {ISessionManager} from '../../src/server/server/auth/SessionManager';
import {SessionData, SessionId} from '../../src/server/auth/Session';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {AccountId} from '@/server/server/auth/Account';

export class FakeSessionManager implements ISessionManager {
  public map: Map<SessionId, SessionData> = new Map();
  initialize(): Promise<void> {
    return Promise.resolve();
  }
  create(authUser: AuthUser, accountId?: AccountId): Promise<SessionId> {
    const sessionId = '1234';
    this.map.set(sessionId, accountId === undefined ? {authUser} : {authUser, accountId});
    return Promise.resolve(sessionId);
  }
  get(sessionid: SessionId): SessionData | undefined {
    return this.map.get(sessionid);
  }
  expire(sessionid: SessionId): Promise<void> {
    this.map.delete(sessionid);
    return Promise.resolve();
  }
  sessionIds(): ReadonlyArray<SessionId> {
    return Array.from(this.map.keys());
  }
}
