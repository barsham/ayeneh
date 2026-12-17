export const RESULT_ORIGIN = 'http://127.0.0.1:5173';
const idPattern = /^[a-f0-9]{32}$/;
const tokenPattern = /^[A-Za-z0-9_-]{64}$/;
const context = 'ayeneh-result:v1:';
const columns = Array.from({ length: 12 }, (_, i) => 'score_' + String(i + 1).padStart(2, '0'));
export type SharedResult = { name: string; submittedAt: string; scores: number[]; answers: number[] | null };
type StoredResult = Record<string, unknown> & { display_name: string; melbourne_time: string; answers_json: string | null };

function bytesFromHex(value: string) {
  return Uint8Array.from(value.match(/../g)!, pair => Number.parseInt(pair, 16));
}
async function signingKey(secret: string | undefined) {
  if (!secret || !/^[a-f0-9]{64}$/.test(secret)) throw new Error('Result links are unavailable');
  return crypto.subtle.importKey('raw', bytesFromHex(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
function encode(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_');
}
function decode(token: string) {
  return Uint8Array.from(atob(token.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
}
export function resultUrlForToken(token: string) {
  if (!tokenPattern.test(token)) throw new Error('Invalid result link');
  return RESULT_ORIGIN + '/result/' + token;
}

// The signed payload makes links stable without exposing results by submission ID.
// Preserve RESULT_LINK_SIGNING_KEY: replacing it invalidates every existing link.
export async function createResultUrl(submissionId: string, secret: string | undefined): Promise<string> {
  if (!idPattern.test(submissionId)) throw new Error('Invalid submission');
  const key = await signingKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(context + submissionId));
  const payload = new Uint8Array(48);
  payload.set(bytesFromHex(submissionId));
  payload.set(new Uint8Array(signature), 16);
  return resultUrlForToken(encode(payload));
}

export async function readSharedResult(db: D1Database, token: string, secret: string | undefined): Promise<SharedResult | null> {
  if (!tokenPattern.test(token)) return null;
  const payload = decode(token);
  if (payload.length !== 48 || encode(payload) !== token) return null;
  const id = Array.from(payload.slice(0, 16), value => value.toString(16).padStart(2, '0')).join('');
  const key = await signingKey(secret);
  const valid = await crypto.subtle.verify('HMAC', key, payload.slice(16), new TextEncoder().encode(context + id));
  if (!valid) return null;
  const row = await db.prepare('SELECT display_name, melbourne_time, ' + columns.join(', ') + ', answers_json FROM results WHERE submission_id = ?').bind(id).first<StoredResult>();
  if (!row) return null;
  const scores = columns.map(column => row[column]);
  const answers: unknown = row.answers_json === null ? null : JSON.parse(row.answers_json);
  if (!scores.every(value => typeof value === 'number' && Number.isInteger(value) && value >= 6 && value <= 30)) throw new Error('Saved result is unavailable');
  if (answers !== null && (!Array.isArray(answers) || answers.length !== 72 || !answers.every(value => Number.isInteger(value) && value >= 1 && value <= 5))) throw new Error('Saved result is unavailable');
  return { name: row.display_name, submittedAt: row.melbourne_time, scores: scores as number[], answers: answers as number[] | null };
}
