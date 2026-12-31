import {expect, use} from 'chai';
import chaiAsPromised from 'chai-as-promised';
use(chaiAsPromised);

import {ITestDatabase} from './ITestDatabase';
import {Game} from '../../src/server/Game';
import {TestPlayer} from '../TestPlayer';
import {restoreTestDatabase, setTestDatabase} from '../testing/setup';
import {testGame} from '../TestGame';
import {GameId, ParticipantId} from '../../src/common/Types';
import {statusCode} from '../../src/common/http/statusCode';
import {cast} from '@/common/utils/utils';
import {SelectInitialCards} from '../../src/server/inputs/SelectInitialCards';
import {AuthUser} from '@/server/server/auth/AuthUser';
import {Account} from '@/server/server/auth/Account';
import {DEFAULT_EXPANSIONS} from '@/common/cards/GameModule';

// Removes any fields that have undefined values, and filters undefined from arrays.
function stripUndefined(obj: unknown): unknown {
  if (obj === null) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.filter((v) => v !== undefined).map(stripUndefined);
  }
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result;
  }
  return obj;
}

/**
 * Describes a database test
 */
export type DatabaseTestDescriptor<T extends ITestDatabase> = {
  name: string,
  constructor: () => T,
  stats: unknown,
  omit?: Partial<{
    purgeUnfinishedGames: boolean,
    markFinished: boolean,
    moreCleaning: boolean,
    sessions: boolean,
    storeParticipants: boolean,
    accounts: boolean,
  }>,
  otherTests?(dbFactory: () => T): void,
};

export function describeDatabaseSuite<T extends ITestDatabase>(dtor: DatabaseTestDescriptor<T>) {
  describe(dtor.name, () => {
    let db: T;
    beforeEach(() => {
      db = dtor.constructor();
      setTestDatabase(db);
      return db.initialize();
    });

    afterEach(async () => {
      restoreTestDatabase();
      await db.afterEach?.();
    });

    it('game is saved', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      const allGames = await db.getGameIds();
      expect(allGames).deep.eq(['game-id-1212']);
    });

    it('getGameIds - removes duplicates', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      cast(player.popWaitingFor(), SelectInitialCards);
      await db.lastSaveGamePromise;
      await db.saveGame(game);

      const allGames = await db.getGameIds();
      expect(allGames).deep.eq(['game-id-1212']);
    });

    it('getGameIds - includes finished games', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      cast(player.popWaitingFor(), SelectInitialCards);
      await db.lastSaveGamePromise;
      Game.newInstance('game-id-2323', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;

      await db.markFinished(game.id);

      const allGameIds = await db.getGameIds();
      expect(allGameIds).has.members(['game-id-1212', 'game-id-2323']);
    });

    it('saveIds', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      await db.saveGame(game);
      await db.saveGame(game);
      await db.saveGame(game);

      const allSaveIds = await db.getSaveIds(game.id);
      expect(allSaveIds).has.members([0, 1, 2, 3]);
    });

    it('getSaveIds returns only the requested game, not games sharing its id prefix', async () => {
      // One game's id can be a prefix of another's, since ids are variable-length
      // ('game-id-1' is a prefix of 'game-id-12'). getSaveIds must return only the
      // requested game's saves, not those of the longer-named game.
      const player1 = TestPlayer.BLACK.newPlayer();
      const game1 = Game.newInstance('game-id-1', [player1], player1.id, 'spectatorid1');
      await db.lastSaveGamePromise;
      await db.saveGame(game1);

      const player2 = TestPlayer.BLUE.newPlayer();
      const game2 = Game.newInstance('game-id-12', [player2], player2.id, 'spectatorid2');
      await db.lastSaveGamePromise;
      await db.saveGame(game2);
      await db.saveGame(game2);

      expect(await db.getSaveIds('game-id-1')).has.members([0, 1]);
      expect(await db.getSaveIds('game-id-12')).has.members([0, 1, 2]);
    });

    if (dtor.omit?.markFinished !== true) {
      it('markFinished', async () => {
        const player = TestPlayer.BLACK.newPlayer();
        const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
        await db.lastSaveGamePromise;
        await db.saveGame(game);
        await db.saveGame(game);
        await db.saveGame(game);

        expect(await db.getSaveIds(game.id)).has.members([0, 1, 2, 3]);
        expect(await db.status(game.id)).eq('running');

        await db.markFinished(game.id);

        expect(await db.status(game.id)).eq('finished');
        const saveIds = await db.getSaveIds(game.id);
        expect(saveIds).has.members([0, 1, 2, 3]);
        expect(await db.completedTime(game.id)).is.not.undefined;
      });

      if (dtor.omit?.moreCleaning !== true) {
        it('moreCleaning', async () => {
          async function createGame(id: GameId) {
            const player = TestPlayer.BLACK.newPlayer();
            const game = Game.newInstance(id, [player], player.id, 'spectatorid');
            await db.lastSaveGamePromise;
            await db.saveGame(game);
            await db.saveGame(game);
            await db.saveGame(game);

            expect(await db.status(game.id)).eq('running');

            await db.markFinished(game.id);

            expect(await db.status(game.id)).eq('finished');
          }

          // Create 2 finished games.
          await createGame('game1-id');
          await createGame('game2-id');

          expect(await db.getSaveIds('game1-id')).has.members([0, 1, 2, 3]);
          expect(await db.completedTime('game1-id')).is.not.undefined;

          expect(await db.getSaveIds('game2-id')).has.members([0, 1, 2, 3]);
          expect(await db.completedTime('game2-id')).is.not.undefined;

          await db.compressCompletedGames('2');

          expect(await db.getSaveIds('game1-id')).has.members([0, 1, 2, 3]);
          expect(await db.completedTime('game1-id')).is.not.undefined;

          expect(await db.getSaveIds('game2-id')).has.members([0, 1, 2, 3]);
          expect(await db.completedTime('game2-id')).is.not.undefined;

          await db.setCompletedTime('game2-id', 100);
          await db.compressCompletedGames('2');

          expect(await db.getSaveIds('game1-id')).has.members([0, 1, 2, 3]);
          expect(await db.completedTime('game1-id')).is.not.undefined;

          expect(await db.getSaveIds('game2-id')).has.members([0, 3]);
          expect(await db.completedTime('game2-id')).is.undefined;
        });
      }
    }

    it('gets player count', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      expect(db.getPlayerCount(game.id)).become(1);
    });

    it('does not find player count by id', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      expect(db.getPlayerCount('g-notfound')).is.rejected;
    });

    if (dtor.omit?.purgeUnfinishedGames !== true) {
      it('purgeUnfinishedGames', async () => {
        const player = TestPlayer.BLACK.newPlayer();
        const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
        await db.lastSaveGamePromise;
        expect(game.lastSaveId).eq(1);

        await db.saveGame(game);
        await db.saveGame(game);
        await db.saveGame(game);

        expect(await db.getSaveIds(game.id)).has.members([0, 1, 2, 3]);

        // A finished game of the same age must NOT be purged: purgeUnfinishedGames
        // only removes games still in progress.
        const finishedPlayer = TestPlayer.BLUE.newPlayer();
        const finishedGame = Game.newInstance('g-finished-game-id', [finishedPlayer], finishedPlayer.id, 'spectatorid2');
        await db.lastSaveGamePromise;
        await db.markFinished(finishedGame.id);

        await db.purgeUnfinishedGames('1');
        expect(await db.getSaveIds(game.id)).has.members([0, 1, 2, 3]);
        const entry = (await db.getParticipants()).find((entry) => entry.gameId === game.id);
        expect(entry?.participantIds).deep.eq([player.id, 'spectatorid']);
        // Doesn't purge until the time has passed.
        await db.purgeUnfinishedGames('-1');
        // await db.purgeUnfinishedGames('0'); This doesn't work! I wonder if it's just too precise a clock problem.
        expect(await db.getSaveIds(game.id)).is.empty;
        const postPurgeEntry = (await db.getParticipants()).find((entry) => entry.gameId === game.id);
        expect(postPurgeEntry).is.undefined;

        // The finished game survived the purge even though it is just as old.
        expect(await db.getSaveIds(finishedGame.id)).is.not.empty;
      });
    }

    it('getGame', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid', {expansions: {...DEFAULT_EXPANSIONS, underworld: true}});
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      player.megaCredits = 200;
      game.log('databaseSuite.getGame test');

      const expected = game.serialize();
      await db.saveGame(game);

      const actual = await db.getGame(game.id);
      expect(actual.gameLog[actual.gameLog.length -1].message).eq('databaseSuite.getGame test');
      expect(actual.gameOptions.expansions.underworld).eq(true);
      expect(stripUndefined(actual)).deep.eq(stripUndefined(expected));
    });

    it('getGameVersion', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      player.megaCredits = 200;
      await db.saveGame(game);

      player.megaCredits = 300;
      await db.saveGame(game);

      player.megaCredits = 400;
      await db.saveGame(game);

      const allSaveIds = await db.getSaveIds(game.id);
      expect(allSaveIds).has.members([0, 1, 2, 3]);

      const serialized0 = await db.getGameVersion(game.id, 0);
      expect(serialized0.players[0].megaCredits).eq(0);

      const serialized1 = await db.getGameVersion(game.id, 1);
      expect(serialized1.players[0].megaCredits).eq(statusCode.ok);

      const serialized2 = await db.getGameVersion(game.id, 2);
      expect(serialized2.players[0].megaCredits).eq(300);

      const serialized3 = await db.getGameVersion(game.id, 3);
      expect(serialized3.players[0].megaCredits).eq(statusCode.badRequest);

      await expect(db.getGameVersion('game-id-123', 0)).to.be.rejectedWith(/Game game-id-123 not found/);
    });

    it('saveGame updates in place when re-saving an existing saveId', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      // A normal save at a fresh saveId (1).
      player.megaCredits = 100;
      await db.saveGame(game);
      expect(await db.getSaveIds(game.id)).has.members([0, 1]);
      expect((await db.getGameVersion(game.id, 1)).players[0].megaCredits).eq(100);

      // Re-save the same saveId (1) with a changed value. This is the upsert / ON CONFLICT
      // path: the existing row is updated in place rather than adding a new save, and the
      // updated value reads back.
      player.megaCredits = 200;
      game.lastSaveId = 1;
      await db.saveGame(game);
      expect(await db.getSaveIds(game.id)).has.members([0, 1]);
      expect((await db.getGameVersion(game.id, 1)).players[0].megaCredits).eq(200);
    });

    it('participantIds', async () => {
      expect(await db.getParticipants()).is.empty;
      testGame(2, {}, '1');
      await db.lastSaveGamePromise;
      expect(await db.getParticipants()).deep.eq([
        {
          'gameId': 'game-id1',
          'participantIds': [
            'p-player1-id1',
            'p-player2-id1',
            'spectator-id1',
          ],
        },
      ]);
      testGame(3, {}, '2');
      await db.lastSaveGamePromise;
      expect(await db.getParticipants()).deep.eq([
        {
          'gameId': 'game-id1',
          'participantIds': [
            'p-player1-id1',
            'p-player2-id1',
            'spectator-id1',
          ],
        },
        {
          'gameId': 'game-id2',
          'participantIds': [
            'p-player1-id2',
            'p-player2-id2',
            'p-player3-id2',
            'spectator-id2',
          ],
        },
      ]);
    });

    if (dtor.omit?.storeParticipants !== true) {
      it('storeParticipants', async () => {
        const gameId: GameId = 'g-dup';
        const participantIds: Array<ParticipantId> = ['p-player1', 'p-player2'];

        await db.storeParticipants({gameId, participantIds});

        expect(await db.getParticipants()).deep.eq([{gameId, participantIds}]);
      });

      it('storeParticipants is reentrant', async () => {
        const gameId: GameId = 'g-dup';
        const participantIds: Array<ParticipantId> = ['p-player1', 'p-player2'];

        await db.storeParticipants({gameId, participantIds});
        await db.storeParticipants({gameId, participantIds});

        expect(await db.getParticipants()).deep.eq([{gameId, participantIds}]);
      });
    }

    it('getGameId by PlayerID and Spectator ID', async () => {
      testGame(2, {}, '1');
      await db.lastSaveGamePromise;
      testGame(3, {}, '2');
      await db.lastSaveGamePromise;
      expect(await db.getGameId('p-player1-id1')).eq('game-id1');
      expect(await db.getGameId('p-player3-id2')).eq('game-id2');
      expect(db.getGameId('p-unknown')).to.be.rejected;

      expect(await db.getGameId('spectator-id1')).eq('game-id1');
      expect(await db.getGameId('spectator-id2')).eq('game-id2');
      expect(db.getGameId('spectator-unknown')).to.be.rejected;
    });

    it('deleteGameNbrSaves', async () => {
      const player = TestPlayer.BLACK.newPlayer();
      const game = Game.newInstance('game-id-1212', [player], player.id, 'spectatorid');
      await db.lastSaveGamePromise;
      expect(game.lastSaveId).eq(1);

      await db.saveGame(game);
      await db.saveGame(game);
      await db.saveGame(game);
      await db.saveGame(game);
      await db.saveGame(game);

      expect(await db.getSaveIds(game.id)).has.members([0, 1, 2, 3, 4, 5]);

      await db.deleteGameNbrSaves(game.id, 2);

      const saveIds = await db.getSaveIds(game.id);
      expect(saveIds).has.members([0, 1, 2, 3]);
    });

    if (dtor.omit?.sessions !== true) {
      const authUser: AuthUser = {id: 'discord:xyz', provider: 'discord', name: 'x'};
      it('createSession', async () => {
        const expirationTimeMillis = Date.now() + 100000;
        await db.createSession({id: '123', expirationTimeMillis, data: {authUser}});
        const sessions = await db.getSessions();
        expect(sessions).deep.eq([{id: '123', expirationTimeMillis, data: {authUser}}]);
      });

      it('deleteSession', async () => {
        const expirationTimeMillis = Date.now() + 100000;
        await db.createSession({id: '123', expirationTimeMillis, data: {authUser}});
        let sessions = await db.getSessions();
        expect(sessions).deep.eq([{id: '123', expirationTimeMillis, data: {authUser}}]);
        await db.deleteSession('123');
        sessions = await db.getSessions();
        expect(sessions).to.be.empty;
      });

      it('expiredSession', async () => {
        const expirationTimeMillis = Date.now() - 1;
        await db.createSession({id: '123', expirationTimeMillis, data: {authUser}});
        const sessions = await db.getSessions();
        expect(sessions).to.be.empty;
      });

      it('deleteExpiredSessions', async () => {
        const live = Date.now() + 100000;
        await db.createSession({id: 'live', expirationTimeMillis: live, data: {authUser}});
        await db.createSession({id: 'expired', expirationTimeMillis: Date.now() - 1, data: {authUser}});

        expect(await db.deleteExpiredSessions()).eq(1);
        expect(await db.getSessions()).deep.eq([{id: 'live', expirationTimeMillis: live, data: {authUser}}]);

        // The live session survives a second pass, which has nothing left to remove.
        expect(await db.deleteExpiredSessions()).eq(0);
        expect(await db.getSessions()).has.length(1);
      });
    }

    if (dtor.omit?.accounts !== true) {
      const account: Account = {id: 'account:abc', displayName: 'Alice', createdTimeMillis: 1000};

      it('createAccount', async () => {
        const accounts = db.accounts!;
        await accounts.createAccount(account, 'discord:111');

        expect(await accounts.getAccount('account:abc')).deep.eq(account);
        expect(await accounts.getAccountIdForLogin('discord:111')).eq('account:abc');
      });

      it('finds no account for an unknown id or login', async () => {
        const accounts = db.accounts!;
        expect(await accounts.getAccount('account:none')).is.undefined;
        expect(await accounts.getAccountIdForLogin('discord:222')).is.undefined;
      });

      it('createAccount refuses a login that already belongs to an account', async () => {
        const accounts = db.accounts!;
        await accounts.createAccount(account, 'discord:111');

        await expect(accounts.createAccount({...account, id: 'account:def'}, 'discord:111')).to.be.rejected;
        expect(await accounts.getAccountIdForLogin('discord:111')).eq('account:abc');
      });

      it('getAccountSeats returns the newest seats first, up to the limit', async () => {
        const accounts = db.accounts!;
        await accounts.addAccountSeat({accountId: 'account:abc', gameId: 'g1', playerId: 'p1', claimedTimeMillis: 1});
        await accounts.addAccountSeat({accountId: 'account:abc', gameId: 'g3', playerId: 'p3', claimedTimeMillis: 3});
        await accounts.addAccountSeat({accountId: 'account:abc', gameId: 'g2', playerId: 'p2', claimedTimeMillis: 2});
        await accounts.addAccountSeat({accountId: 'account:def', gameId: 'g4', playerId: 'p4', claimedTimeMillis: 4});

        const seats = await accounts.getAccountSeats('account:abc', 2);

        expect(seats.map((s) => s.gameId)).deep.eq(['g3', 'g2']);
      });

      it('addAccountSeat ignores a seat it already has', async () => {
        const accounts = db.accounts!;
        await accounts.addAccountSeat({accountId: 'account:abc', gameId: 'g1', playerId: 'p1', claimedTimeMillis: 1});
        await accounts.addAccountSeat({accountId: 'account:abc', gameId: 'g1', playerId: 'p1', claimedTimeMillis: 2});

        expect(await accounts.getAccountSeats('account:abc', 10)).deep.eq([{accountId: 'account:abc', gameId: 'g1', playerId: 'p1', claimedTimeMillis: 1}]);
      });
    }

    it('stats', async () => {
      const result = await db.stats();
      expect(result).deep.eq(dtor.stats);
    });

    dtor.otherTests?.(() => db);
  });
}
