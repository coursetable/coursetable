import type express from 'express';
import { Database } from 'bun:sqlite';
import { afterAll, beforeEach, describe, expect, it, mock } from 'bun:test';
import { drizzle } from 'drizzle-orm/pg-proxy';

// Execute Drizzle's DELETE against real rows without a Postgres service.
const database = new Database(':memory:');
for (const table of ['studentFriendRequests', 'studentFriends']) {
  database.run(`CREATE TABLE "${table}" (
    id INTEGER PRIMARY KEY,
    "netId" TEXT NOT NULL,
    "friendNetId" TEXT NOT NULL
  )`);
}
const db = drizzle((query, parameters: unknown[]) =>
  Promise.resolve({
    rows: database.query(query).values(...(parameters as string[])),
  }),
);
await mock.module('../config.ts', () => ({ db, graphqlClient: {} }));
const { cancelFriendRequest } = await import('./friends.handlers.js');

async function cancel(body: unknown) {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(value: unknown) {
      this.body = value;
      return this;
    },
    sendStatus(code: number) {
      this.statusCode = code;
      return this;
    },
  };
  await cancelFriendRequest(
    { user: { netId: 'me001' }, body } as express.Request,
    response as unknown as express.Response,
  );
  return response;
}

beforeEach(() => {
  database.run('DELETE FROM "studentFriendRequests"');
  database.run('DELETE FROM "studentFriends"');
});
afterAll(() => database.close());

describe('cancelFriendRequest', () => {
  it('deletes only the selected outgoing request', async () => {
    database.run(`INSERT INTO "studentFriendRequests" ("netId", "friendNetId")
      VALUES ('me001', 'bob12'), ('bob12', 'me001'), ('me001', 'alice12')`);

    expect((await cancel({ friendNetId: 'bob12' })).statusCode).toBe(200);
    expect(
      database
        .query('SELECT "netId", "friendNetId" FROM "studentFriendRequests"')
        .all(),
    ).toEqual([
      { netId: 'bob12', friendNetId: 'me001' },
      { netId: 'me001', friendNetId: 'alice12' },
    ]);
  });

  it('preserves a friendship accepted before cancellation', async () => {
    database.run(`INSERT INTO "studentFriends" ("netId", "friendNetId")
      VALUES ('me001', 'bob12'), ('bob12', 'me001')`);
    const response = await cancel({ friendNetId: 'bob12' });

    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({ error: 'NO_FRIEND_REQUEST' });
    expect(
      database
        .query('SELECT "netId", "friendNetId" FROM "studentFriends"')
        .all(),
    ).toEqual([
      { netId: 'me001', friendNetId: 'bob12' },
      { netId: 'bob12', friendNetId: 'me001' },
    ]);
  });

  it('cannot cancel another user’s outgoing request', async () => {
    database.run(`INSERT INTO "studentFriendRequests" ("netId", "friendNetId")
      VALUES ('alice12', 'bob12')`);

    const response = await cancel({ netId: 'alice12', friendNetId: 'bob12' });
    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({ error: 'NO_FRIEND_REQUEST' });
    expect(
      database
        .query('SELECT "netId", "friendNetId" FROM "studentFriendRequests"')
        .all(),
    ).toEqual([{ netId: 'alice12', friendNetId: 'bob12' }]);
  });

  it('rejects malformed input', async () => {
    const response = await cancel({ friendNetId: ['bob12'] });
    expect(response.statusCode).toBe(400);
    expect(response.body).toEqual({ error: 'INVALID_REQUEST' });
  });
});
