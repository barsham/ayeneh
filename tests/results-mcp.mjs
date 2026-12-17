import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { handleResultsMcp } from '../lib/results-mcp.ts';

// Synthetic records in an isolated SQLite database. This file never accesses a
// live Site, real identity, real participant data, Google Sheets, or the network.
const owner = 'owner@example.test';
const signingKey = 'ab'.repeat(32);
const expectedResultUrl = id => 'http://127.0.0.1:5173/result/' + Buffer.concat([
  Buffer.from(id, 'hex'),
  createHmac('sha256', Buffer.from(signingKey, 'hex')).update('ayeneh-result:v1:' + id).digest(),
]).toString('base64url');
const identity = {
  'oai-authenticated-user-id': 'site-scoped-test-owner',
  'oai-authenticated-user-email': owner,
};
const call = (args = {}) => ({
  jsonrpc: '2.0', id: 'test-request', method: 'tools/call',
  params: { name: 'read_ayeneh_submissions', arguments: args },
});
const request = (body, who = identity) => new Request('https://example.test/mcp', {
  method: 'POST',
  headers: { 'content-type': 'application/json', ...who },
  body: JSON.stringify(body),
});
const response = async (runtime, body = call(), who = identity) => {
  const res = await handleResultsMcp(request(body, who), runtime);
  return { res, json: await res.json() };
};
function deniedDb() {
  let queries = 0;
  return {
    DB: { prepare() { queries++; throw new Error('No SQL allowed in this test'); } },
    queries: () => queries,
  };
}
function fixture(count = 3) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../drizzle/0000_results.sql', import.meta.url), 'utf8'));
  sql.exec(readFileSync(new URL('../drizzle/0001_answers.sql', import.meta.url), 'utf8'));
  sql.exec('ALTER TABLE results ADD COLUMN participant_json TEXT');
  const rows = [];
  const columns = Array.from({ length: 12 }, (_, i) => 'score_' + String(i + 1).padStart(2, '0'));
  const insert = sql.prepare('INSERT INTO results (submission_id, melbourne_time, display_name, ' +
    columns.join(', ') + ', answers_json) VALUES (' + Array(16).fill('?').join(',') + ')');
  for (let i = 0; i < count; i++) {
    // IDs deliberately sort in reverse insertion order, to exercise rowid pagination.
    const submission_id = String(1000 - i).padStart(32, '0');
    const answers = i === 1 ? null : Array.from({ length: 72 }, (_, j) => 1 + (i + j) % 5);
    const scores = Array.from({ length: 12 }, (_, j) => 6 + (i * 7 + j) % 25);
    const row = { submission_id, melbourne_time: '2026-01-01 10:00:00', display_name: 'شخص نمونه ' + (i + 1), scores, answers, result_url: expectedResultUrl(submission_id) };
    insert.run(submission_id, row.melbourne_time, row.display_name, ...scores, answers === null ? null : JSON.stringify(answers));
    rows.push(row);
  }
  const queries = [];
  const DB = {
    prepare(query) {
      return { bind(...args) {
        queries.push({ query, args });
        return { async all() { return { success: true, results: sql.prepare(query).all(...args) }; } };
      } };
    },
  };
  return { runtime: { DB, RESULTS_OWNER_EMAIL: owner, RESULT_LINK_SIGNING_KEY: signingKey }, rows, sql, queries };
}

test('anonymous, mismatched and incomplete identity/configuration never read the database', async () => {
  const cases = [
    { who: {}, allowed: owner },
    { who: { 'oai-authenticated-user-email': owner }, allowed: owner },
    { who: { 'oai-authenticated-user-id': 'test-owner' }, allowed: owner },
    { who: { ...identity, 'oai-authenticated-user-email': 'visitor@example.test' }, allowed: owner },
    { who: { ...identity, 'oai-authenticated-user-id': '   ' }, allowed: owner },
    { who: identity, allowed: undefined },
    { who: identity, allowed: ' ' },
  ];
  for (const { who, allowed } of cases) {
    const bomb = deniedDb();
    const { res, json } = await response({ DB: bomb.DB, RESULTS_OWNER_EMAIL: allowed }, call(), who);
    assert.equal(res.status, 403);
    assert.equal(json.error.code, -32001);
    assert.equal(json.result, undefined);
    assert.equal(bomb.queries(), 0);
    assert.equal(res.headers.get('cache-control'), 'private, no-store');
  }
});

test('anonymous discovery exposes only tool metadata and does not access records', async () => {
  const bomb = deniedDb();
  for (const method of ['server/discover', 'tools/list', 'ping']) {
    const { res, json } = await response({ DB: bomb.DB }, { jsonrpc: '2.0', id: 1, method }, {});
    assert.equal(res.status, 200);
    assert.equal(json.error, undefined);
    if (method === 'tools/list') {
      assert.equal(json.result.tools.length, 3);
      assert.equal(json.result.tools[1].name, "read_ayeneh_story_submissions");
      assert.equal(json.result.tools[0].inputSchema.properties.limit.maximum, 25);
      assert.equal(json.result.tools[0].annotations.readOnlyHint, true);
    }
    assert.equal(json.result.rows, undefined);
    assert.equal(bomb.queries(), 0);
  }
});

test('the verified owner gets the stored 72 answers and scores, including legacy null answers', async () => {
  const { runtime, rows, sql } = fixture();
  try {
    const { res, json } = await response(runtime);
    assert.equal(res.status, 200);
    assert.equal(json.result.isError, false);
    assert.deepEqual(json.result.structuredContent, { rows, next_cursor: null });
    assert.deepEqual(JSON.parse(json.result.content[0].text), json.result.structuredContent);
    assert.equal(json.result.structuredContent.rows[1].answers, null);
    assert.equal(json.result.structuredContent.rows[0].answers.length, 72);
    assert.equal('answers_json' in json.result.structuredContent.rows[0], false);
    const mixedCase = await response({ ...runtime, RESULTS_OWNER_EMAIL: ' OWNER@EXAMPLE.TEST ' });
    assert.equal(mixedCase.json.result.isError, false);
  } finally { sql.close(); }
});

test('bounded rowid pagination returns each submission exactly once and ends at null', async () => {
  const { runtime, rows, queries, sql } = fixture(53);
  try {
    for (const limit of [1, 7, 25]) {
      let cursor = 0;
      const returned = [];
      let pages = 0;
      do {
        const { json } = await response(runtime, call({ cursor, limit }));
        const data = json.result.structuredContent;
        assert.equal(json.result.isError, false);
        assert.ok(data.rows.length <= limit);
        returned.push(...data.rows);
        assert.ok(data.next_cursor === null || data.next_cursor > cursor);
        cursor = data.next_cursor;
        if (++pages > 54) throw new Error('Pagination did not terminate');
      } while (cursor !== null);
      assert.deepEqual(returned, rows);
      assert.equal(new Set(returned.map(x => x.submission_id)).size, 53);
    }
    assert.ok(queries.every(q => q.args[1] <= 26));
    const { json } = await response(runtime, call({ cursor: 10000, limit: 25 }));
    assert.deepEqual(json.result.structuredContent, { rows: [], next_cursor: null });
  } finally { sql.close(); }
});

test('invalid pagination, unknown arguments and unknown tools cannot query the database', async () => {
  const bomb = deniedDb();
  const runtime = { DB: bomb.DB, RESULTS_OWNER_EMAIL: owner };
  const invalid = [
    [], 1, 'arguments', { extra: true },
    { cursor: -1 }, { cursor: 1.5 }, { cursor: '1' }, { cursor: false }, { cursor: Number.MAX_SAFE_INTEGER + 1 },
    { limit: 0 }, { limit: 26 }, { limit: 2.5 }, { limit: '25' }, { limit: true },
  ];
  for (const args of invalid) {
    const { json } = await response(runtime, call(args));
    assert.equal(json.error.code, -32602);
    assert.equal(bomb.queries(), 0);
  }
  const unknown = call(); unknown.params.name = 'arbitrary_query';
  assert.equal((await response(runtime, unknown)).json.error.code, -32602);
  assert.equal(bomb.queries(), 0);
});

test('malformed or oversized requests never access the database', async () => {
  const bomb = deniedDb();
  const runtime = { DB: bomb.DB, RESULTS_OWNER_EMAIL: owner };
  for (const raw of ['{', JSON.stringify(Array(2).fill(call())), JSON.stringify({ ...call(), id: {} })]) {
    const req = new Request('https://example.test/mcp', { method: 'POST', headers: { 'content-type': 'application/json', ...identity }, body: raw });
    const res = await handleResultsMcp(req, runtime);
    assert.equal(res.status, 400);
    assert.equal(bomb.queries(), 0);
  }
  const huge = new Request('https://example.test/mcp', { method: 'POST', headers: { 'content-type': 'application/json', ...identity }, body: JSON.stringify({ ...call(), padding: 'x'.repeat(9000) }) });
  assert.equal((await handleResultsMcp(huge, runtime)).status, 413);
  assert.equal(bomb.queries(), 0);
});

test('invalid stored data or a failed query cannot return partial participant rows', async () => {
  const { runtime, sql } = fixture();
  try {
    sql.prepare('UPDATE results SET answers_json = ? WHERE rowid = 3').run(JSON.stringify(Array(72).fill(9)));
    const { json } = await response(runtime);
    assert.equal(json.result.isError, true);
    assert.equal(json.result.structuredContent, undefined);
    assert.equal(JSON.stringify(json).includes('شخص نمونه'), false);
    const failed = await response({ DB: deniedDb().DB, RESULTS_OWNER_EMAIL: owner });
    assert.equal(failed.json.result.isError, true);
    assert.equal(failed.json.result.structuredContent, undefined);
  } finally { sql.close(); }
});

test('missing or malformed signing configuration cannot return partial rows without links', async () => {
  const { runtime, sql } = fixture();
  try {
    for (const key of [undefined, '', 'not-a-key']) {
      const { json } = await response({ ...runtime, RESULT_LINK_SIGNING_KEY: key });
      assert.equal(json.result.isError, true);
      assert.equal(json.result.structuredContent, undefined);
      assert.equal(JSON.stringify(json).includes('شخص نمونه'), false);
    }
  } finally { sql.close(); }
});
