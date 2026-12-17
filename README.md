# Axiom — RAG Science Companion

A responsive React and TypeScript research workspace for source-grounded science exploration.

## Features

- Conversational science research interface with live AI responses
- Configurable OpenAI-compatible API endpoint, model ID, and session-only API key
- BYOK support for providers exposing the OpenAI-compatible chat completions API
- Knowledge-source and document management
- Web search, document search, and citation controls
- Responsive desktop, tablet, and mobile layouts
- Android app packaging through Capacitor
- Windows desktop installer through Electron

## AI provider setup

Open **Agent settings** and enter the provider's API base URL, model ID, and API key. The default values target OpenAI-compatible chat completions. The key remains in application memory for the current session and is not written to localStorage; it is sent directly from the app to the configured provider. Some providers may block browser requests with CORS, in which case a small server-side proxy will be needed.

The current connection powers ordinary chat completions. Uploaded source files are currently tracked in the research workspace but are not yet parsed, embedded, or retrieved as a true RAG pipeline. Web search and source-grounded retrieval remain future integrations.

## Development

```bash
npm ci
npm run dev
```

Production web build:

```bash
npm run build
```

## Android APK

The **Build Android APK** GitHub Actions workflow builds the web app, packages it with Capacitor, and publishes an installable debug APK as both a workflow artifact and the `android-latest` prerelease.

Open the [Actions workflow](https://github.com/coder6573-eng/RAG-AI-DEMO/actions/workflows/android-apk.yml) to view runs and download `Axiom-debug.apk`.

## Windows EXE

The **Build Windows EXE** GitHub Actions workflow packages Axiom as a Windows x64 installer. It runs on pushes to `main` and can also be started manually from GitHub Actions.

The installer is uploaded as the `Axiom-Windows-EXE` workflow artifact and published in the `windows-latest` prerelease. The installer lets you choose its installation folder.
