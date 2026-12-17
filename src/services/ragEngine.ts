import type { AgentSettings, Citation, Source } from '../types';

const API_ROOT = 'https://api.openai.com/v1';
const DB_NAME = 'axiom-rag-engine';
const STORE_NAME = 'chunks';
const PDF_MODULE = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
const PDF_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
const MAMMOTH_SCRIPT = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';

export type RetrievedChunk = {
  id: string;
  sourceId: string;
  sourceName: string;
  chunkIndex: number;
  content: string;
  embedding: number[];
  score: number;
};

type StoredChunk = Omit<RetrievedChunk, 'score'>;

type EmbeddingResponse = {
  data: Array<{ embedding: number[]; index: number }>;
};

type ResponsePayload = {
  output_text?: string;
  output?: Array<{
    type: string;
    content?: Array<{
      type: string;
      text?: string;
      annotations?: Array<{ type: string; url?: string; title?: string }>;
    }>;
  }>;
};

type PdfDocument = {
  numPages: number;
  getPage: (page: number) => Promise<{
    getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
  }>;
};

declare global {
  interface Window {
    mammoth?: {
      extractRawText: (input: { arrayBuffer: ArrayBuffer }) => Promise<{ value: string }>;
    };
  }
}

let mammothLoader: Promise<void> | null = null;

function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('sourceId', 'sourceId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the vector database.'));
  });
}

async function requestOpenAI<T>(path: string, apiKey: string, init?: RequestInit): Promise<T> {
  const key = apiKey.trim();
  if (!key) throw new Error('Add your OpenAI API key in Agent settings first.');

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(API_ROOT + path, {
        ...init,
        headers: {
          Authorization: 'Bearer ' + key,
          'Content-Type': 'application/json',
          ...init?.headers,
        },
      });
    } catch {
      throw new Error('Could not reach OpenAI. Check your internet connection and try again.');
    }

    if (response.ok) return await response.json() as T;

    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      await new Promise((resolve) => window.setTimeout(resolve, 750 * (attempt + 1)));
      continue;
    }
    const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(body?.error?.message || 'OpenAI request failed (' + response.status + ').');
  }
  throw new Error('OpenAI could not complete the request. Please try again.');
}

export async function validateOpenAIKey(apiKey: string): Promise<void> {
  await requestOpenAI('/models', apiKey);
}

function cleanText(value: string): string {
  return value
    .replace(/\r/g, '')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function chunkText(value: string, maxLength = 1400, overlap = 180): string[] {
  const text = cleanText(value);
  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + maxLength, text.length);
    if (end < text.length) {
      const paragraph = text.lastIndexOf('\n', end);
      const space = text.lastIndexOf(' ', end);
      const boundary = Math.max(paragraph, space);
      if (boundary > start + maxLength * 0.65) end = boundary;
    }
    const chunk = text.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= text.length) break;
    const next = Math.max(0, end - overlap);
    start = next <= start ? end : next;
  }
  return chunks;
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import(/* @vite-ignore */ PDF_MODULE) as {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument: (options: { data: Uint8Array }) => { promise: Promise<PdfDocument> };
  };
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str || '').join(' '));
  }
  return pages.join('\n\n');
}

function loadMammoth(): Promise<void> {
  if (window.mammoth) return Promise.resolve();
  if (mammothLoader) return mammothLoader;
  mammothLoader = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = MAMMOTH_SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      mammothLoader = null;
      reject(new Error('Could not load the DOCX reader. Check your connection and retry.'));
    };
    document.head.appendChild(script);
  });
  return mammothLoader;
}

async function extractText(file: File): Promise<string> {
  const extension = file.name.split('.').pop()?.toLowerCase() || '';
  if (extension === 'pdf') return extractPdf(file);
  if (extension === 'docx') {
    await loadMammoth();
    if (!window.mammoth) throw new Error('The DOCX reader did not initialize.');
    const result = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (['txt', 'md', 'csv', 'json', 'xml', 'html', 'htm'].includes(extension) || file.type.startsWith('text/')) {
    const text = await file.text();
    if (extension === 'html' || extension === 'htm') {
      return new DOMParser().parseFromString(text, 'text/html').body.textContent || '';
    }
    return text;
  }
  throw new Error((extension.toUpperCase() || 'This file') + ' is not supported. Use PDF, DOCX, TXT, MD, CSV, JSON, or HTML.');
}

async function embed(texts: string[], apiKey: string): Promise<number[][]> {
  const response = await requestOpenAI<EmbeddingResponse>('/embeddings', apiKey, {
    method: 'POST',
    body: JSON.stringify({ model: 'text-embedding-3-small', input: texts }),
  });
  return response.data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
}

async function replaceChunks(sourceId: string, chunks: StoredChunk[]): Promise<void> {
  const db = await database();
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('sourceId');
    const cursor = index.openCursor(IDBKeyRange.only(sourceId));
    cursor.onsuccess = () => {
      const current = cursor.result;
      if (current) {
        current.delete();
        current.continue();
      } else {
        chunks.forEach((chunk) => store.put(chunk));
      }
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Could not save the vector index.'));
  });
  db.close();
}

export async function indexDocument(
  file: File,
  source: Source,
  apiKey: string,
  onProgress: (progress: number) => void,
): Promise<number> {
  onProgress(3);
  const text = await extractText(file);
  const pieces = chunkText(text);
  if (!pieces.length) throw new Error('No readable text was found in this document.');

  const records: StoredChunk[] = [];
  const batchSize = 32;
  for (let start = 0; start < pieces.length; start += batchSize) {
    const batch = pieces.slice(start, start + batchSize);
    const vectors = await embed(batch, apiKey);
    batch.forEach((content, offset) => {
      records.push({
        id: source.id + '-' + (start + offset),
        sourceId: source.id,
        sourceName: source.name,
        chunkIndex: start + offset,
        content,
        embedding: vectors[offset],
      });
    });
    onProgress(Math.min(95, 8 + Math.round((records.length / pieces.length) * 85)));
  }
  await replaceChunks(source.id, records);
  onProgress(100);
  return records.length;
}

async function sourceChunks(sourceId: string): Promise<StoredChunk[]> {
  const db = await database();
  const chunks = await new Promise<StoredChunk[]>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).index('sourceId').getAll(IDBKeyRange.only(sourceId));
    request.onsuccess = () => resolve(request.result as StoredChunk[]);
    request.onerror = () => reject(request.error ?? new Error('Could not read the vector index.'));
  });
  db.close();
  return chunks;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    dot += a[index] * b[index];
    magnitudeA += a[index] * a[index];
    magnitudeB += b[index] * b[index];
  }
  if (!magnitudeA || !magnitudeB) return 0;
  return dot / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB));
}

export async function retrieveChunks(
  query: string,
  sourceIds: string[],
  apiKey: string,
  topK: number,
): Promise<RetrievedChunk[]> {
  if (!sourceIds.length) return [];
  const [queryVector] = await embed([query], apiKey);
  const groups = await Promise.all(sourceIds.map(sourceChunks));
  return groups.flat()
    .map((chunk) => ({ ...chunk, score: cosineSimilarity(queryVector, chunk.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function deleteIndexedSource(sourceId: string): Promise<void> {
  await replaceChunks(sourceId, []);
}

function responseText(payload: ResponsePayload): string {
  if (payload.output_text?.trim()) return payload.output_text.trim();
  return (payload.output || [])
    .filter((item) => item.type === 'message')
    .flatMap((item) => item.content || [])
    .filter((item) => item.type === 'output_text')
    .map((item) => item.text || '')
    .join('\n')
    .trim();
}

export async function generateAnswer(
  question: string,
  chunks: RetrievedChunk[],
  settings: AgentSettings,
): Promise<{ content: string; citations: Citation[] }> {
  const context = chunks.map((chunk, index) => (
    '[' + (index + 1) + '] Source: ' + chunk.sourceName + ', excerpt ' + (chunk.chunkIndex + 1) + '\n' + chunk.content
  )).join('\n\n---\n\n');
  const styleInstructions = {
    Simple: 'Use simple language, short sentences, and a helpful analogy when useful.',
    Balanced: 'Balance clear explanations with important technical detail.',
    Technical: 'Use precise technical language and include relevant detail and caveats.',
  }[settings.responseStyle];

  const instructions = [
    settings.systemPrompt,
    styleInstructions,
    'Use the supplied document excerpts when they are relevant. Do not invent facts or sources.',
    settings.citations
      ? 'Cite document-backed claims with the matching bracketed source number, for example [1].'
      : 'Do not add a references section.',
    settings.webSearch
      ? 'Use web search for current information or when local documents do not answer the question. Distinguish web evidence from document evidence.'
      : 'Do not claim that you searched the web.',
    chunks.length
      ? 'If the excerpts are insufficient, clearly say what is missing instead of guessing.'
      : 'No document excerpts were retrieved. Answer from general knowledge or web search and make clear that no document evidence was used.',
    settings.deepResearch
      ? 'Give a thorough, structured response with key findings, evidence, and a concise conclusion.'
      : 'Keep the response focused and easy to scan.',
    'Return plain text with short paragraphs. Do not use markdown tables.',
  ].join('\n');

  const input = 'Question:\n' + question + '\n\nDocument excerpts:\n' + (context || 'None retrieved.');
  const body: Record<string, unknown> = {
    model: settings.model,
    instructions,
    input,
    temperature: settings.creativity,
    max_output_tokens: settings.deepResearch ? 1800 : 1000,
    store: false,
  };
  if (settings.webSearch) {
    body.tools = [{ type: 'web_search_preview' }];
  }

  const payload = await requestOpenAI<ResponsePayload>('/responses', settings.apiKey, {
    method: 'POST',
    body: JSON.stringify(body),
  });

  const content = responseText(payload);
  if (!content) throw new Error('OpenAI returned an empty response. Please try again.');

  const citations: Citation[] = settings.citations ? chunks.map((chunk) => ({
    title: chunk.sourceName + ' · excerpt ' + (chunk.chunkIndex + 1),
    publisher: 'Local document · match ' + Math.round(chunk.score * 100) + '%',
    sourceId: chunk.sourceId,
    excerpt: chunk.content.slice(0, 320),
  })) : [];

  const seenUrls = new Set<string>();
  if (settings.citations) {
    (payload.output || []).flatMap((item) => item.content || []).forEach((item) => {
      (item.annotations || []).forEach((annotation) => {
        if (annotation.type === 'url_citation' && annotation.url && !seenUrls.has(annotation.url)) {
          seenUrls.add(annotation.url);
          citations.push({
            title: annotation.title || annotation.url,
            publisher: 'Web source',
            url: annotation.url,
          });
        }
      });
    });
  }
  return { content, citations };
}
