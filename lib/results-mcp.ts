import {exportShort} from './library-store.ts';
import { createResultUrl } from './result-links.ts';
import { createStoryUrl } from './story-links.ts';
import { countThemes, validStoryAnswers } from './story.ts';
type Runtime = { DB: D1Database; RESULTS_OWNER_EMAIL?: string; RESULT_LINK_SIGNING_KEY?: string };
type StoredRow = Record<string, unknown> & { sync_cursor: number; answers_json: string | null };
const tool = {
  name: 'read_ayeneh_submissions',
  title: 'Read Ayeneh submissions',
  description: 'Read a page of saved questionnaire submissions for the Site owner. Includes names, 12 scores, all available 72 answers and each submission’s permanent result_url. Private data for the owner’s Google Sheets sync; never disclose participant data or result links publicly. Continue using next_cursor until null.',
  inputSchema: {
    type: 'object', additionalProperties: false,
    properties: {
      cursor: { type: 'integer', minimum: 0, description: 'Use zero for a full scan, then the returned next_cursor.' },
      limit: { type: 'integer', minimum: 1, maximum: 25, description: 'Maximum submissions per page; default 25.' }
    }
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
};
const storyTool = {
  ...tool,
  name: 'read_ayeneh_story_submissions',
  title: 'Read Ayeneh story submissions',
  description: 'Owner-only export of opted-in story exercise submissions. Returns optional nicknames, 12 zero-based choice indices in order, six raw theme counts, and permanent result links. Free narratives are never stored. Private information; do not disclose participant data or links publicly. Continue pagination using next_cursor until null.'
};
const libraryTool={...tool,name:'read_ayeneh_collection_submissions',title:'Read Ayeneh library submissions',description:'Private owner-only Google Sheets sync. Paginated consented spectrum and short test rows including tab, test_id, answers, scores, code, result_url and private participant details. Never disclose personal data or links.'};
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'oai-authenticated-user-id' };
const json = (data: unknown, status = 200) => Response.json(data, { status, headers });
const fail = (id: unknown, code: number, message: string, status = 200) => json({ jsonrpc: '2.0', id, error: { code, message } }, status);
const own = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

// Sites dispatch supplies verified identity headers. Public visitors cannot read records.
function isOwner(request: Request, runtime: Runtime) {
  const email = request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
  const allowed = runtime.RESULTS_OWNER_EMAIL?.trim().toLowerCase();
  return !!allowed && !!request.headers.get('oai-authenticated-user-id')?.trim() && email === allowed;
}

export async function handleResultsMcp(request: Request, runtime: Runtime): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') return fail(null, -32600, 'JSON required', 415);
  let body: unknown;
  try {
    const reader = request.body?.getReader();
    if (!reader) return fail(null, -32700, 'Invalid JSON', 400);
    let bytes = 0, raw = '';
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 8192) { await reader.cancel(); return fail(null, -32600, 'Request too large', 413); }
      raw += decoder.decode(value, { stream: true });
    }
    body = JSON.parse(raw + decoder.decode());
  } catch { return fail(null, -32700, 'Invalid JSON', 400); }
  if (!own(body) || body.jsonrpc !== '2.0' || typeof body.method !== 'string') return fail(null, -32600, 'Invalid request', 400);
  const id = body.id ?? null;
  if (id !== null && typeof id !== 'string' && typeof id !== 'number') return fail(null, -32600, 'Invalid ID', 400);
  const result = (value: unknown) => json({ jsonrpc: '2.0', id, result: value });
  switch (body.method) {
    case 'server/discover': return result({ supportedVersions: ['2026-07-28'], capabilities: { tools: {} }, serverInfo: { name: 'ayeneh-results', version: '1.0.0' } });
    case 'initialize': return result({ protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'ayeneh-results', version: '1.0.0' } });
    case 'notifications/initialized': return new Response(null, { status: 202, headers });
    case 'ping': return result({});
    case 'tools/list': return result({ tools: [tool,storyTool,libraryTool] });
    case 'tools/call': break;
    default: return fail(id, -32601, 'Method not found');
  }
  // Authorize before accepting arguments or preparing any SQL query.
  if (!isOwner(request, runtime)) return fail(id, -32001, 'Owner access required', 403);
  if (!own(body.params) || (body.params.name !== tool.name && body.params.name !== storyTool.name && body.params.name !== libraryTool.name)) return fail(id, -32602, 'Unknown tool');
  const isStory=body.params.name===storyTool.name;
  const args = body.params.arguments ?? {};
  if (!own(args) || Object.keys(args).some(key => key !== 'cursor' && key !== 'limit')) return fail(id, -32602, 'Invalid arguments');
  const cursor = args.cursor ?? 0, limit = args.limit ?? 25;
  if (!Number.isSafeInteger(cursor) || Number(cursor) < 0 || !Number.isSafeInteger(limit) || Number(limit) < 1 || Number(limit) > 25) return fail(id, -32602, 'Invalid pagination');
  try {
    if(body.params.name===libraryTool.name){
      const data=await exportShort(runtime.DB,Number(cursor),Number(limit),runtime.RESULT_LINK_SIGNING_KEY);
      return result({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data,isError:false});
    }
    if(isStory){
      type StoryRow={sync_cursor:number;participant_json:string|null; submission_id:string; melbourne_time:string; display_name:string; choices_json:string; version:number};
      const stored=await runtime.DB.prepare('SELECT rowid AS sync_cursor, participant_json, submission_id, melbourne_time, display_name, choices_json, version FROM story_results WHERE rowid > ? ORDER BY rowid ASC LIMIT ?').bind(cursor,Number(limit)+1).all<StoryRow>();
      if(!stored.success)throw Error('Read unavailable');
      const page=stored.results.slice(0,Number(limit));
      const rows=await Promise.all(page.map(async row=>{
        const answers:unknown=JSON.parse(row.choices_json);
        if(row.version!==1||!validStoryAnswers(answers))throw Error('Invalid stored choices');
        return {...JSON.parse(row.participant_json||'{}'),submission_id:row.submission_id,melbourne_time:row.melbourne_time,display_name:row.display_name,answers,theme_counts:countThemes(answers),result_url:await createStoryUrl(row.submission_id,runtime.RESULT_LINK_SIGNING_KEY)};
      }));
      const data={rows,next_cursor:stored.results.length>Number(limit)?page[page.length-1].sync_cursor:null};
      return result({content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data,isError:false});
    }
    const cols = Array.from({ length: 12 }, (_, i) => 'score_' + String(i + 1).padStart(2, '0'));
    const stored = await runtime.DB.prepare('SELECT rowid AS sync_cursor, participant_json, submission_id, melbourne_time, display_name, ' + cols.join(', ') + ', answers_json FROM results WHERE rowid > ? ORDER BY rowid ASC LIMIT ?').bind(cursor, Number(limit) + 1).all<StoredRow>();
    if (!stored.success) throw new Error('Read unavailable');
    const page = stored.results.slice(0, Number(limit));
    const rows = await Promise.all(page.map(async row => {
      const answers: unknown = row.answers_json === null ? null : JSON.parse(row.answers_json);
      const scores = cols.map(col => row[col]);
      if (answers !== null && (!Array.isArray(answers) || answers.length !== 72 || !answers.every(value => Number.isInteger(value) && value >= 1 && value <= 5))) throw new Error('Invalid stored answers');
      if (!scores.every(value => typeof value === 'number' && Number.isInteger(value) && value >= 6 && value <= 30)) throw new Error('Invalid stored scores');
      return { ...JSON.parse(String(row.participant_json||'{}')),submission_id: row.submission_id, melbourne_time: row.melbourne_time, display_name: row.display_name, scores, answers, result_url: await createResultUrl(String(row.submission_id), runtime.RESULT_LINK_SIGNING_KEY) };
    }));
    const data = { rows, next_cursor: stored.results.length > Number(limit) ? page[page.length - 1].sync_cursor : null };
    return result({ content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data, isError: false });
  } catch {
    return result({ content: [{ type: 'text', text: 'Saved submissions could not be read. No data was changed. Retry later.' }], isError: true });
  }
}
