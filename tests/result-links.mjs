import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { createResultUrl, readSharedResult, RESULT_ORIGIN } from '../lib/result-links.ts';

// Isolated synthetic data and a fixed TEST key. Never contacts a live Site,
// reads production secrets, or saves personal data in this test file.
const key = '73'.repeat(32);
const otherKey = '2a'.repeat(32);
const ids = ['00112233445546778899aabbccddeeff', 'ffeeddccbbaa49887766554433221100'];
const tokenFrom = url => new URL(url).pathname.split('/').at(-1);
const signedUrl = id => RESULT_ORIGIN + '/result/' + Buffer.concat([
  Buffer.from(id, 'hex'),
  createHmac('sha256', Buffer.from(key, 'hex')).update('ayeneh-result:v1:' + id).digest(),
]).toString('base64url');

function blockedDb() {
  let reads = 0;
  return {
    db: { prepare() { reads++; throw new Error('Invalid links must not reach SQL'); } },
    reads: () => reads,
  };
}

function fixture() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../drizzle/0000_results.sql', import.meta.url), 'utf8'));
  sql.exec(readFileSync(new URL('../drizzle/0001_answers.sql', import.meta.url), 'utf8'));
  const rows = [
    { name: 'پاسخ نمونه', submittedAt: '2026-01-01 10:00:00', scores: Array(12).fill(18), answers: Array(72).fill(3) },
    { name: 'پاسخ قدیمی', submittedAt: '2026-01-01 09:00:00', scores: Array(12).fill(12), answers: null },
  ];
  const columns = Array.from({ length: 12 }, (_, i) => 'score_' + String(i + 1).padStart(2, '0'));
  const insert = sql.prepare('INSERT INTO results (submission_id, melbourne_time, display_name, ' + columns.join(',') + ', answers_json) VALUES (' + Array(16).fill('?').join(',') + ')');
  rows.forEach((row, i) => insert.run(ids[i], row.submittedAt, row.name, ...row.scores, row.answers === null ? null : JSON.stringify(row.answers)));
  const queries = [];
  const db = {
    prepare(query) {
      return { bind(...args) {
        queries.push({ query, args });
        return { async first() { return sql.prepare(query).get(...args) ?? null; } };
      } };
    },
  };
  return { db, sql, rows, queries };
}

test('links are stable per submission, distinct across submissions, and use a full independent HMAC', async () => {
  const link = await createResultUrl(ids[0], key);
  assert.equal(link, signedUrl(ids[0]));
  assert.equal(link, await createResultUrl(ids[0], key));
  assert.notEqual(link, await createResultUrl(ids[1], key));
  assert.notEqual(link, await createResultUrl(ids[0], otherKey));
  const token = tokenFrom(link);
  assert.match(token, /^[A-Za-z0-9_-]{64}$/);
  assert.equal(Buffer.from(token, 'base64url').length, 48);
  assert.equal(new URL(link).search, '');
  assert.equal(new URL(link).hash, '');
});

test('valid links retrieve only their corresponding existing result, preserving legacy null answers', async () => {
  const { db, sql, rows, queries } = fixture();
  try {
    const before = sql.prepare('SELECT * FROM results ORDER BY rowid').all();
    for (let i = 0; i < ids.length; i++) {
      const result = await readSharedResult(db, tokenFrom(await createResultUrl(ids[i], key)), key);
      assert.deepEqual(result, rows[i]);
      assert.deepEqual(Object.keys(result).sort(), ['answers', 'name', 'scores', 'submittedAt']);
    }
    assert.deepEqual(queries.map(x => x.args), ids.map(id => [id]));
    assert.ok(queries.every(x => x.query.includes('WHERE submission_id = ?')));
    assert.deepEqual(sql.prepare('SELECT * FROM results ORDER BY rowid').all(), before);
  } finally { sql.close(); }
});

test('raw submission IDs, malformed links and tampered payloads never reach the database', async () => {
  const blocked = blockedDb();
  const token = tokenFrom(await createResultUrl(ids[0], key));
  const payloadTampered = Buffer.from(token, 'base64url'); payloadTampered[0] ^= 1;
  const signatureTampered = Buffer.from(token, 'base64url'); signatureTampered[47] ^= 1;
  const forged = Buffer.concat([Buffer.from(ids[0], 'hex'), Buffer.alloc(32)]).toString('base64url');
  const invalid = [
    '', ids[0], token.slice(1), token + '=', token + '/', token.slice(0, -1) + '+',
    "' OR 1=1 --", payloadTampered.toString('base64url'), signatureTampered.toString('base64url'), forged,
  ];
  for (const candidate of invalid) assert.equal(await readSharedResult(blocked.db, candidate, key), null);
  assert.equal(await readSharedResult(blocked.db, token, otherKey), null);
  assert.equal(blocked.reads(), 0);
});

test('missing or malformed signing configuration fails closed before any result lookup', async () => {
  const blocked = blockedDb();
  const token = tokenFrom(await createResultUrl(ids[0], key));
  for (const badKey of [undefined, '', 'abc', 'AB'.repeat(32), 'x'.repeat(64)]) {
    await assert.rejects(readSharedResult(blocked.db, token, badKey), /Result links are unavailable/);
    await assert.rejects(createResultUrl(ids[0], badKey), /Result links are unavailable/);
  }
  for (const badId of ['', ids[0].toUpperCase(), 'a'.repeat(31), 'a'.repeat(33), 'x'.repeat(32)]) {
    await assert.rejects(createResultUrl(badId, key), /Invalid submission/);
  }
  assert.equal(blocked.reads(), 0);
});

test('a correctly signed but nonexistent submission returns no result', async () => {
  const { db, sql, queries } = fixture();
  try {
    const unknownId = 'ab'.repeat(16);
    const result = await readSharedResult(db, tokenFrom(await createResultUrl(unknownId, key)), key);
    assert.equal(result, null);
    assert.deepEqual(queries.map(x => x.args), [[unknownId]]);
  } finally { sql.close(); }
});

test('invalid stored answers cannot be returned as a valid shared result', async () => {
  const { db, sql } = fixture();
  try {
    sql.prepare('UPDATE results SET answers_json = ? WHERE submission_id = ?').run(JSON.stringify(Array(72).fill(9)), ids[0]);
    await assert.rejects(readSharedResult(db, tokenFrom(await createResultUrl(ids[0], key)), key), /Saved result is unavailable/);
  } finally { sql.close(); }
});
