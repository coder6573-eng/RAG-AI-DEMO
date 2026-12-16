# Axiom — RAG Science Companion

A responsive React and TypeScript research workspace for source-grounded science exploration.

## Features

- Conversational science research interface
- Knowledge-source and document management
- Web search, document search, and citation controls
- Responsive desktop, tablet, and mobile layouts
- Android app packaging through Capacitor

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
