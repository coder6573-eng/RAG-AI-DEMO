# Axiom — RAG Science Companion

A responsive React/TypeScript research workspace with a local Node.js retrieval-augmented generation (RAG) service.

## Working RAG pipeline

- Ingest TXT, Markdown, CSV, JSON, HTML and XML files (25 MB per file).
- Normalize text and split it into overlapping, paragraph-aware chunks.
- Persist document metadata, chunks and embeddings in a local JSON knowledge store.
- Generate vectors through a configurable OpenAI-compatible embeddings endpoint.
- Retrieve with cosine similarity plus lexical relevance; keyword retrieval remains available when no embedding model is configured.
- Restrict retrieval to enabled sources, rank the best passages, and provide those passages to the chat model.
- Ask the chat model to ground claims in evidence and cite retrieved passages as [S1], [S2], etc.
- Remove indexed documents from the knowledge store through the Research space.

## Start locally

Use two terminals:

```bash
npm ci
npm run server
```

In the second terminal:

```bash
npm run dev
```

The RAG API listens on `http://127.0.0.1:8787`; the Vite app normally runs on `http://localhost:5173`. The API binds to loopback by default and stores its index in `backend/data/knowledge.json`.

For a different API address, set `VITE_RAG_API_URL` at build time. For a non-default frontend origin, set `RAG_CORS_ORIGIN` for the server. Do not expose the unauthenticated local API to a public network. A public deployment needs authentication, HTTPS, rate limits, request validation and a production database.

## Configure an AI provider

Open **Agent settings** and configure:

- API base URL
- Chat model ID
- Embedding model ID (for example, `text-embedding-3-small`)
- API key

The provider must expose OpenAI-compatible `/chat/completions` and, for semantic retrieval, `/embeddings` endpoints. Without an embedding model/key, ingestion and keyword retrieval still work, but vector search is unavailable. The key is held in app memory and passed to the local RAG service for provider requests; it is not stored in the knowledge index.

## Current extraction boundary

This implementation currently extracts text from TXT, MD, CSV, JSON, HTML, HTM and XML. PDF, DOCX, PPTX, OCR, scanned images, tables embedded in office documents, and audio/video transcription are not implemented in this version; those files are rejected rather than silently indexed as empty text.

The local store is a JSON file intended for a single-user development setup, not concurrent multi-user production. For production, replace it with a transactional database/vector store and add authentication, per-user isolation, background ingestion, backups, observability and deletion guarantees.

## Production web build

```bash
npm run build
```

## Android APK

The **Build Android APK** GitHub Actions workflow builds the web app, packages it with Capacitor, and publishes an installable debug APK as both a workflow artifact and the `android-latest` prerelease.

Open the [Actions workflow](https://github.com/coder6573-eng/RAG-AI-DEMO/actions/workflows/android-apk.yml) to view runs and download `Axiom-debug.apk`.

The APK needs a reachable RAG server. A server running on a laptop is not automatically reachable as `127.0.0.1` from an Android device; configure `VITE_RAG_API_URL` to the server's reachable address and secure that deployment before exposing it.

## Windows EXE

The **Build Windows EXE** GitHub Actions workflow packages Axiom as a Windows x64 installer. The installer is uploaded as the `Axiom-Windows-EXE` workflow artifact and published in the `windows-latest` prerelease.
