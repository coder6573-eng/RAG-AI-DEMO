# Axiom — Private RAG Science Companion

A responsive React/TypeScript research workspace with a complete in-app retrieval-augmented generation (RAG) engine. It runs in the browser, the Android APK, and the Windows desktop build without a separate server.

## What works

- **Document ingestion:** add PDF, DOCX, TXT, Markdown, CSV, JSON, XML, and HTML files (up to 25 MB each). PDF text is read with pdf.js and DOCX text with Mammoth, both loaded from CDN on demand.
- **Vector indexing:** text is cleaned, split into overlapping paragraph-aware chunks (~1,400 characters with 180-character overlap), embedded with OpenAI `text-embedding-3-small`, and stored in IndexedDB (`axiom-rag-engine`). Each source shows live indexing progress and its chunk count, and can be enabled, disabled, or removed.
- **Semantic retrieval:** each question is embedded and ranked against all chunks from enabled sources with cosine similarity. The top 6 passages are retrieved for normal questions and up to 12 in Deep research mode.
- **Grounded answers:** retrieved passages are sent to OpenAI's Responses API (`gpt-4o-mini`, `gpt-4.1-mini`, or `gpt-4.1`) with instructions to answer only from evidence when relevant and flag missing information.
- **Optional live web search:** when enabled, the Responses API `web_search_preview` tool supplements document evidence, and web citations are listed separately from local document excerpts.
- **Citations:** answers list retrieved document excerpts with their source name, excerpt number, and similarity match, plus any web sources returned by OpenAI.
- **Persistence:** settings, conversations, the API key, and source metadata are stored in `localStorage` on the device. Vector chunks live in IndexedDB.

## Add your API key

Open **Agent settings** (gear icon in the header, sidebar, or the onboarding banner) and paste an OpenAI API key. Use **Test connection** to verify it with OpenAI, then save. The key is stored only on this device and sent only to `https://api.openai.com`.

## Run locally

```bash
npm ci
npm run dev
```

Build the production web app:

```bash
npm run build
```

## Android APK

The **Build Android APK** workflow builds the web app, packages it with Capacitor, and publishes the debug APK as the `android-latest` prerelease and as a workflow artifact.

Download the latest APK: [Axiom-debug.apk](https://github.com/coder6573-eng/RAG-AI-DEMO/releases/download/android-latest/Axiom-debug.apk)

The APK runs the full RAG pipeline on-device: add your OpenAI API key in Agent settings, add documents, and start asking questions. No backend server is required.

## Windows EXE

The **Build Windows EXE** workflow packages Axiom with Electron and publishes the installer in the `windows-latest` prerelease and as a workflow artifact.

## Notes

- This is a single-user, on-device setup. The API key is stored locally in `localStorage`; anyone with access to the unlocked device can use it. Use a restricted OpenAI project key and do not share the device while a key is saved.
- `backend/` contains an older optional local Node RAG service kept for reference; the app UI does not depend on it.
