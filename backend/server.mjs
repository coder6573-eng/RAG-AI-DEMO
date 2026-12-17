import http from 'node:http';
import { URL } from 'node:url';
import { ingestDocument, retrieve, listDocuments, removeDocument } from './rag.mjs';

const PORT = Number(process.env.RAG_PORT || 8787);
const HOST = process.env.RAG_HOST || '127.0.0.1';
const MAX_BODY = 22 * 1024 * 1024;

function send(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'access-control-allow-origin': process.env.RAG_CORS_ORIGIN || 'http://localhost:5173',
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'content-type',
    'cache-control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

async function body(req) {
  let raw = '';
  for await (const part of req) {
    raw += part;
    if (raw.length > MAX_BODY) throw Object.assign(new Error('Request exceeds 22 MB.'), { status: 413 });
  }
  return raw ? JSON.parse(raw) : {};
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'GET' && url.pathname === '/health') return send(res, 200, { ok: true, service: 'axiom-rag', version: 1 });
    if (req.method === 'GET' && url.pathname === '/api/documents') return send(res, 200, { documents: await listDocuments() });
    if (req.method === 'POST' && url.pathname === '/api/ingest') {
      const input = await body(req);
      if (!input.name || typeof input.text !== 'string' || !input.text.trim()) return send(res, 400, { error: 'A filename and non-empty extracted text are required.' });
      if (input.text.length > 15_000_000) return send(res, 413, { error: 'A document may contain at most 15 million characters.' });
      const result = await ingestDocument(input, input.provider || {});
      return send(res, 201, result);
    }
    if (req.method === 'POST' && url.pathname === '/api/query') {
      const input = await body(req);
      if (!input.query || typeof input.query !== 'string') return send(res, 400, { error: 'A question is required.' });
      const result = await retrieve(input);
      return send(res, 200, result);
    }
    if (req.method === 'DELETE' && url.pathname.startsWith('/api/documents/')) {
      const id = decodeURIComponent(url.pathname.split('/').pop());
      return send(res, 200, { removed: await removeDocument(id) });
    }
    return send(res, 404, { error: 'Route not found.' });
  } catch (error) {
    console.error(error);
    return send(res, error.status || 500, { error: error.message || 'Unexpected RAG server error.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Axiom RAG API listening at http://${HOST}:${PORT}`);
  console.log('Keep this service bound to localhost unless you add authentication and HTTPS.');
});
