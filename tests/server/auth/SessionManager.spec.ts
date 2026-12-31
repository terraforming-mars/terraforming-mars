import {expect} from 'chai';
import {fail, AssertionError} from 'assert';
import {SessionManager} from '../../../src/server/server/auth/SessionManager';
import {FakeClock} from '../../common/FakeClock';
import {InMemoryDatabase} from '../../testing/InMemoryDatabase';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {DiscordUser} from '@/server/server/auth/discord';

describe('SessionManager', () => {
  let fakeClock: FakeClock;
  let database: InMemoryDatabase;
  let authUser: AuthUser;

  beforeEach(() => {
    fakeClock = new FakeClock();
    database = new InMemoryDatabase(fakeClock);
    authUser = {
      id: 'discord:theid',
      provider: 'discord',
      name: 'thename',
    };
  });

  it('sanity', async () => {
    const sessionManager = new SessionManager(
      fakeClock,
      database,
      /* expiration_time_millis= */1_000,
    );
    await sessionManager.initialize();

    const sessionId = await sessionManager.create(authUser);
    const actual = sessionManager.get(sessionId)?.authUser;

    expect(actual).deep.eq(authUser);
  });

  it('cannot initialize twice', async () => {
    const sessionManager = new SessionManager(
      fakeClock,
      database,
      /* expiration_time_millis= */1_000,
    );
    await sessionManager.initialize();
    try {
      await sessionManager.initialize();
      fail('Should not initialize twice');
    } catch (expected) {
      /** Only propagate assertion errors */
      if (expected instanceof AssertionError) {
        throw expected;
      }
    }
  });

  it('expire', async () => {
    const sessionManager = new SessionManager(
      fakeClock,
      database,
      /* expiration_time_millis= */1_000,
    );
    await sessionManager.initialize();

    const sessionId = await sessionManager.create(authUser);

    expect(sessionManager.get(sessionId)).is.not.undefined;

    await sessionManager.expire(sessionId);

    expect(sessionManager.get(sessionId)).is.undefined;
  });

  it('expire-by-clock', async () => {
    const sessionManager = new SessionManager(
      fakeClock,
      database,
      /* expiration_time_millis= */1_000,
    );
    await sessionManager.initialize();

    const sessionId = await sessionManager.create(authUser);

    expect(sessionManager.get(sessionId)).is.not.undefined;

    fakeClock.millis += 2000;

    expect(sessionManager.get(sessionId)).is.undefined;
  });

  it('initialize reads sessions', async () => {
    await database.createSession({
      id: 'session-id',
      data: {
        authUser: authUser,
      },
      expirationTimeMillis: 1001,
    });

    fakeClock.millis = 1000;

    const sessionManager = new SessionManager(
      fakeClock,
      database,
      /* expiration_time_millis= */1_000,
    );
    await sessionManager.initialize();

    expect(sessionManager.get('session-id')).is.not.undefined;
  });

  it('reads a session that holds the whole Discord profile', async () => {
    const profile: DiscordUser = {id: 'theid', username: 'thename', discriminator: '0', global_name: 'The Name', avatar: 'hash', locale: 'en-US'};
    await database.createSession({id: 'session-id', data: {discordUser: profile}, expirationTimeMillis: 1001});
    fakeClock.millis = 1000;
    const sessionManager = new SessionManager(fakeClock, database, /* expiration_time_millis= */1_000);
    await sessionManager.initialize();

    expect(sessionManager.get('session-id')?.authUser).deep.eq({id: 'discord:theid', provider: 'discord', name: 'The Name', avatar: 'hash'});
  });

  it('stores the account id', async () => {
    const sessionManager = new SessionManager(fakeClock, database, 1_000);
    await sessionManager.initialize();

    const withAccount = await sessionManager.create(authUser, 'account:abc');
    const withoutAccount = await sessionManager.create(authUser);

    expect(sessionManager.get(withAccount)?.accountId).eq('account:abc');
    expect(sessionManager.get(withoutAccount)?.accountId).is.undefined;
  });

  it('forgets the account id when the session expires', async () => {
    const sessionManager = new SessionManager(fakeClock, database, 1_000);
    await sessionManager.initialize();
    const sessionId = await sessionManager.create(authUser, 'account:abc');

    fakeClock.millis += 1_000;

    expect(sessionManager.get(sessionId)?.accountId).is.undefined;
  });
});
