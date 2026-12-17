import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT, 'data');
const STORE = path.join(DATA_DIR, 'knowledge.json');
const CHUNK_SIZE = 1100;
const CHUNK_OVERLAP = 180;
const TOP_K = 6;

async function load() {
  try { return JSON.parse(await readFile(STORE, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return { documents: [], chunks: [] }; throw error; }
}
async function save(db) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(STORE, JSON.stringify(db), 'utf8');
}

function splitText(text) {
  const normalized = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const chunks = [];
  let start = 0;
  while (start < normalized.length) {
    let end = Math.min(start + CHUNK_SIZE, normalized.length);
    if (end < normalized.length) {
      const boundary = Math.max(normalized.lastIndexOf('\n', end), normalized.lastIndexOf('. ', end), normalized.lastIndexOf(' ', end));
      if (boundary > start + CHUNK_SIZE * 0.55) end = boundary + 1;
    }
    const content = normalized.slice(start, end).trim();
    if (content.length > 40) chunks.push(content);
    if (end >= normalized.length) break;
    start = Math.max(start + 1, end - CHUNK_OVERLAP);
  }
  return chunks;
}

async function providerRequest(provider, endpoint, payload) {
  if (!provider?.apiKey || !provider?.baseUrl) return null;
  const base = provider.baseUrl.replace(/\/+$/, '');
  const response = await fetch(`${base}/${endpoint}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${provider.apiKey}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(60000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `Provider request failed (${response.status}).`);
  return data;
}

async function embed(texts, provider) {
  if (!provider?.apiKey || !provider?.embeddingModel) return null;
  const output = [];
  for (let offset = 0; offset < texts.length; offset += 64) {
    const batch = texts.slice(offset, offset + 64);
    const result = await providerRequest(provider, 'embeddings', { model: provider.embeddingModel, input: batch });
    const vectors = result?.data?.sort((a, b) => a.index - b.index).map(item => item.embedding);
    if (!vectors || vectors.length !== batch.length) throw new Error('The embedding provider returned an incomplete vector batch.');
    output.push(...vectors);
  }
  return output;
}

function terms(text) {
  return (text.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || []).filter(word => !STOP.has(word));
}
const STOP = new Set('the and for that with this from have are was were what when where which who how why into your their about then than them they you its our can could would should does did has had not but all any use using'.split(' '));

function lexicalScore(query, content) {
  const q = new Set(terms(query));
  if (!q.size) return 0;
  const words = terms(content);
  const counts = new Map();
  for (const word of words) counts.set(word, (counts.get(word) || 0) + 1);
  let score = 0;
  for (const word of q) if (counts.has(word)) score += 1 + Math.log1p(counts.get(word));
  return score / Math.sqrt(q.size * Math.max(words.length, 1));
}

function cosine(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return aa && bb ? dot / Math.sqrt(aa * bb) : 0;
}

export async function ingestDocument(input, provider) {
  const parts = splitText(input.text);
  if (!parts.length) throw new Error('No usable text was found in this document.');
  let vectors = null;
  let embeddingWarning = '';
  try { vectors = await embed(parts, provider); }
  catch (error) { embeddingWarning = error.message; }
  const db = await load();
  const id = randomUUID();
  const createdAt = new Date().toISOString();
  const doc = { id, name: String(input.name).slice(0, 240), createdAt, chunks: parts.length, characters: input.text.length, embeddingModel: vectors ? provider.embeddingModel : null };
  db.documents = db.documents.filter(item => item.name !== doc.name);
  db.chunks = db.chunks.filter(item => item.documentId !== id && item.name !== doc.name);
  parts.forEach((content, index) => db.chunks.push({
    id: randomUUID(), documentId: id, name: doc.name, index, content,
    embedding: vectors?.[index] || null, embeddingModel: vectors ? provider.embeddingModel : null,
  }));
  db.documents.push(doc);
  await save(db);
  return { document: doc, chunkCount: parts.length, embedded: Boolean(vectors), message: vectors ? 'Document indexed with vector embeddings.' : (embeddingWarning ? 'Document indexed with keyword search; embeddings unavailable: ' + embeddingWarning : 'Document indexed with lexical search. Add an embedding model to enable semantic vector retrieval.') };
}

export async function retrieve(input) {
  const db = await load();
  const selectedIds = Array.isArray(input.documentIds) ? new Set(input.documentIds) : null;
  const availableChunks = selectedIds ? db.chunks.filter(chunk => selectedIds.has(chunk.documentId)) : db.chunks;
  if (!availableChunks.length) return { answer: 'No indexed documents yet. Add a text-based source in the Research space first.', sources: [], retrieved: 0 };
  const provider = input.provider || {};
  let queryVector = null;
  try { queryVector = await embed([input.query], provider).then(v => v?.[0] || null); } catch { queryVector = null; }
  const ranked = availableChunks.map(chunk => {
    const semantic = queryVector && chunk.embedding && chunk.embeddingModel === provider.embeddingModel ? cosine(queryVector, chunk.embedding) : 0;
    const lexical = lexicalScore(input.query, chunk.content);
    const score = queryVector && chunk.embedding && chunk.embeddingModel === provider.embeddingModel ? semantic * 0.78 + lexical * 0.22 : lexical;
    return { ...chunk, score, semantic, lexical };
  }).filter(item => item.score > 0.005).sort((a, b) => b.score - a.score).slice(0, TOP_K);

  if (!ranked.length) return { answer: 'I could not find relevant passages in the indexed documents. Try a more specific question or add a relevant source.', sources: [], retrieved: 0 };
  const sources = ranked.map((item, index) => ({
    id: `S${index + 1}`, documentId: item.documentId, title: item.name,
    chunk: item.index + 1, score: Number(item.score.toFixed(4)), excerpt: item.content.slice(0, 360),
  }));
  const evidence = ranked.map((item, index) => `[S${index + 1}] Document: ${item.name} (chunk ${item.index + 1})\n${item.content}`).join('\n\n');
  if (!provider.apiKey || !provider.model) {
    return { answer: `Retrieved ${ranked.length} relevant passage(s). Connect a chat model to generate an answer grounded in this evidence.\n\n${ranked.map((item, i) => `[S${i + 1}] ${item.content.slice(0, 500)}`).join('\n\n')}`, sources, retrieved: ranked.length };
  }
  const system = `You are Axiom, a source-grounded research assistant. Answer the user's question using the supplied evidence. Do not invent facts or claim a document says something it does not. If evidence is insufficient, say so clearly. Cite every factual claim with [S1], [S2], etc. Distinguish inference from direct evidence.\n\nEVIDENCE:\n${evidence}`;
  const completion = await providerRequest(provider, 'chat/completions', {
    model: provider.model, temperature: Number.isFinite(input.temperature) ? input.temperature : 0.2,
    messages: [
      { role: 'system', content: system },
      ...(Array.isArray(input.history) ? input.history.slice(-8).filter(m => ['user','assistant'].includes(m.role)).map(m => ({ role: m.role, content: String(m.content).slice(0, 6000) })) : []),
      { role: 'user', content: input.query },
    ],
  });
  const answer = completion?.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('The AI provider returned an empty answer.');
  return { answer: answer.trim(), sources, retrieved: ranked.length };
}

export async function listDocuments() {
  const db = await load();
  return db.documents.map(({ id, name, createdAt, chunks, characters, embeddingModel }) => ({ id, name, createdAt, chunks, characters, embedded: Boolean(embeddingModel) }));
}
export async function removeDocument(id) {
  const db = await load();
  const before = db.documents.length;
  db.documents = db.documents.filter(doc => doc.id !== id);
  db.chunks = db.chunks.filter(chunk => chunk.documentId !== id);
  await save(db);
  return before !== db.documents.length;
}
