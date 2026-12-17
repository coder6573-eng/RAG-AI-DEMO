import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Maximize2,
  Menu,
  Minimize2,
  PanelRight,
  Settings2,
  Share2,
  UploadCloud,
  X,
} from 'lucide-react';
import { ChatMessages } from './components/ChatMessages';
import { Composer } from './components/Composer';
import { ContextPanel } from './components/ContextPanel';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { Welcome } from './components/Welcome';
import { defaultSettings, initialConversations, initialSources } from './data';
import { deleteIndexedSource, generateAnswer, indexDocument, retrieveChunks } from './services/ragEngine';
import type { AgentSettings, Conversation, Message, Source } from './types';

const STORAGE = {
  settings: 'axiom-settings-v2',
  sources: 'axiom-sources-v2',
  conversations: 'axiom-conversations-v2',
};

const SUPPORTED = new Set(['pdf', 'docx', 'txt', 'md', 'csv', 'json', 'xml', 'html', 'htm']);

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

function loadSources(): Source[] {
  return loadStored<Source[]>(STORAGE.sources, initialSources)
    .filter((source) => source.status === 'ready')
    .map((source) => ({
      ...source,
      progress: undefined,
      error: undefined,
    }));
}

function loadConversations(): Conversation[] {
  return loadStored<Conversation[]>(STORAGE.conversations, initialConversations)
    .map((conversation) => ({
      ...conversation,
      messages: conversation.messages.filter((message) => !message.pending),
    }))
    .filter((conversation) => conversation.messages.length > 0);
}

function loadSettings(): AgentSettings {
  return { ...defaultSettings, ...loadStored<Partial<AgentSettings>>(STORAGE.settings, {}) };
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function App() {
  const [conversations, setConversations] = useState<Conversation[]>(loadConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>(loadSources);
  const [attachments, setAttachments] = useState<Source[]>([]);
  const [settings, setSettings] = useState<AgentSettings>(loadSettings);
  const [draft, setDraft] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(() => window.innerWidth > 1180);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  const activeConversation = conversations.find((item) => item.id === activeId) ?? null;
  const readySources = useMemo(() => sources.filter((source) => source.status === 'ready'), [sources]);
  const notify = useCallback((message: string) => setToast({ message, id: Date.now() }), []);

  useEffect(() => {
    localStorage.setItem(STORAGE.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE.sources, JSON.stringify(sources.map((source) => ({
      ...source,
      progress: undefined,
    }))));
  }, [sources]);

  useEffect(() => {
    const persisted = conversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.filter((message) => !message.pending),
    })).filter((conversation) => conversation.messages.length > 0);
    localStorage.setItem(STORAGE.conversations, JSON.stringify(persisted));
  }, [conversations]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setActiveId(null);
        setDraft('');
        setAttachments([]);
      }
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        if (window.innerWidth <= 1180) setContextOpen(false);
      }
    };
    const handleFullscreen = () => {
      if (!document.fullscreenElement) setImmersive(false);
    };
    document.addEventListener('keydown', handleKeyboard);
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => {
      document.removeEventListener('keydown', handleKeyboard);
      document.removeEventListener('fullscreenchange', handleFullscreen);
    };
  }, []);

  const startNewChat = () => {
    setActiveId(null);
    setDraft('');
    setAttachments([]);
    setSidebarOpen(false);
  };

  const selectConversation = (id: string) => {
    setActiveId(id);
    setSidebarOpen(false);
    setAttachments([]);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const withinSize = incoming.filter((file) => file.size <= 25 * 1024 * 1024);
    const supported = withinSize.filter((file) => (
      SUPPORTED.has(file.name.split('.').pop()?.toLowerCase() || '')
    ));
    if (withinSize.length < incoming.length) {
      notify('Some files were skipped because the maximum file size is 25 MB.');
    }
    if (supported.length < withinSize.length) {
      notify('Some files were skipped. Use PDF, DOCX, TXT, MD, CSV, JSON, or HTML.');
    }
    if (!supported.length) return;
    if (!settings.apiKey.trim()) {
      setSettingsOpen(true);
      notify('Add and test your OpenAI API key before indexing documents.');
      return;
    }

    for (const file of supported) {
      const timestamp = Date.now();
      const source: Source = {
        id: `source-${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        size: formatFileSize(file.size),
        kind: file.name.split('.').pop()?.toUpperCase() || 'FILE',
        enabled: true,
        status: 'indexing',
        progress: 0,
      };
      setSources((current) => [source, ...current]);

      try {
        const chunkCount = await indexDocument(file, source, settings.apiKey, (progress) => {
          setSources((current) => current.map((item) => (
            item.id === source.id ? { ...item, progress } : item
          )));
        });
        const readySource: Source = { ...source, status: 'ready', progress: 100, chunkCount };
        setSources((current) => current.map((item) => item.id === source.id ? readySource : item));
        setAttachments((current) => [...current, readySource]);
        notify(`${file.name} indexed into ${chunkCount} searchable chunks.`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Indexing failed.';
        setSources((current) => current.map((item) => (
          item.id === source.id ? { ...item, status: 'error', progress: undefined, error: message } : item
        )));
        notify(`${file.name}: ${message}`);
      }
    }
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content || isSending) return;
    if (!settings.apiKey.trim()) {
      setSettingsOpen(true);
      notify('Connect your OpenAI API key to start researching.');
      return;
    }

    const timestamp = Date.now();
    const pendingId = `assistant-${timestamp}`;
    const conversationId = activeConversation?.id ?? `exploration-${timestamp}`;
    const userMessage: Message = { id: `user-${timestamp}`, role: 'user', content };
    const pendingMessage: Message = {
      id: pendingId,
      role: 'assistant',
      content: 'Searching your sources and preparing an evidence-grounded answer',
      pending: true,
    };

    if (activeConversation) {
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? { ...conversation, messages: [...conversation.messages, userMessage, pendingMessage] }
          : conversation
      )));
    } else {
      const title = content.length > 42 ? `${content.slice(0, 42).trim()}…` : content;
      setConversations((current) => [{
        id: conversationId,
        title,
        group: 'Today',
        messages: [userMessage, pendingMessage],
      }, ...current]);
      setActiveId(conversationId);
    }

    setDraft('');
    setAttachments([]);
    setIsSending(true);

    try {
      const sourceIds = settings.documentSearch
        ? sources.filter((source) => source.enabled && source.status === 'ready').map((source) => source.id)
        : [];
      const chunks = await retrieveChunks(
        content,
        sourceIds,
        settings.apiKey,
        settings.deepResearch ? 12 : 6,
      );
      const answer = await generateAnswer(content, chunks, settings);
      const assistantMessage: Message = {
        id: pendingId,
        role: 'assistant',
        content: answer.content,
        citations: answer.citations,
      };
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? {
            ...conversation,
            messages: conversation.messages.map((message) => (
              message.id === pendingId ? assistantMessage : message
            )),
          }
          : conversation
      )));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The research request failed.';
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? {
            ...conversation,
            messages: conversation.messages.map((item) => (
              item.id === pendingId
                ? {
                  id: pendingId,
                  role: 'assistant',
                  content: `I could not complete that request. ${message}`,
                  error: true,
                }
                : item
            )),
          }
          : conversation
      )));
      notify(message);
    } finally {
      setIsSending(false);
    }
  };

  const handlePrompt = (prompt: string) => {
    setDraft(prompt);
    window.setTimeout(() => {
      const textarea = document.querySelector<HTMLTextAreaElement>('.composer textarea');
      textarea?.focus();
      textarea?.setSelectionRange(prompt.length, prompt.length);
    }, 0);
  };

  const toggleSetting = (key: 'webSearch' | 'documentSearch' | 'citations' | 'deepResearch') => {
    setSettings((current) => ({ ...current, [key]: !current[key] }));
  };

  const toggleSource = (id: string) => {
    setSources((current) => current.map((source) => (
      source.id === id ? { ...source, enabled: !source.enabled } : source
    )));
  };

  const removeSource = (id: string) => {
    setSources((current) => current.filter((source) => source.id !== id));
    setAttachments((current) => current.filter((source) => source.id !== id));
    void deleteIndexedSource(id).catch(() => undefined);
  };

  const shareConversation = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify(activeConversation ? 'Conversation link copied.' : 'Workspace link copied.');
    } catch {
      notify('Clipboard access is unavailable on this device.');
    }
  };

  const toggleExhibition = async () => {
    if (immersive) {
      setImmersive(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      if (window.innerWidth > 1180) setContextOpen(true);
      return;
    }
    setImmersive(true);
    setSidebarOpen(false);
    setContextOpen(false);
    try {
      await document.documentElement.requestFullscreen();
      notify('Exhibition mode enabled. Press Esc to return.');
    } catch {
      notify('Distraction-free exhibition layout enabled.');
    }
  };

  return (
    <div className={`app-shell ${sidebarOpen ? 'sidebar-is-open' : ''} ${contextOpen ? 'context-is-open' : ''} ${immersive ? 'is-immersive' : ''}`}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        sourceCount={sources.length}
        onSelect={selectConversation}
        onNew={startNewChat}
        onOpenSources={() => { setContextOpen(true); setSidebarOpen(false); }}
        onOpenSettings={() => setSettingsOpen(true)}
        onClose={() => setSidebarOpen(false)}
      />
      <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar overlay" />

      <main
        className="main-panel"
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void handleFiles(event.dataTransfer.files);
        }}
      >
        <header className="main-header">
          <div className="main-header-left">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Menu size={21} /></button>
            <div className="header-title">
              <h2>{activeConversation?.title || 'New exploration'}</h2>
              <span>
                <i />
                {readySources.length
                  ? `${readySources.length} ${readySources.length === 1 ? 'source' : 'sources'} indexed`
                  : 'Private RAG research workspace'}
              </span>
            </div>
          </div>
          <div className="header-actions">
            <button className="exhibition-button" onClick={toggleExhibition}>
              {immersive ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              <span>{immersive ? 'Exit exhibition' : 'Exhibition mode'}</span>
            </button>
            <button className="icon-button header-icon" onClick={shareConversation} aria-label="Share conversation" title="Share"><Share2 size={19} /></button>
            <button className="icon-button header-icon" onClick={() => setSettingsOpen(true)} aria-label="Agent settings" title="Agent settings"><Settings2 size={19} /></button>
            <button className={`icon-button header-icon context-toggle ${contextOpen ? 'active' : ''}`} onClick={() => setContextOpen((value) => !value)} aria-label="Toggle research space" title="Research space"><PanelRight size={20} /></button>
          </div>
        </header>

        <section className={`chat-scroll ${activeConversation ? 'has-messages' : ''}`}>
          {activeConversation
            ? <ChatMessages messages={activeConversation.messages} onNotify={notify} />
            : (
              <Welcome
                onPrompt={handlePrompt}
                hasApiKey={Boolean(settings.apiKey)}
                onConnectKey={() => setSettingsOpen(true)}
              />
            )}
        </section>

        <Composer
          draft={draft}
          attachments={attachments}
          webSearch={settings.webSearch}
          deepResearch={settings.deepResearch}
          model={settings.model}
          busy={isSending}
          onDraftChange={setDraft}
          onSubmit={() => { void sendMessage(); }}
          onFiles={(files) => { void handleFiles(files); }}
          onRemoveAttachment={(id) => setAttachments((current) => current.filter((file) => file.id !== id))}
          onToggleWeb={() => toggleSetting('webSearch')}
          onToggleDeepResearch={() => toggleSetting('deepResearch')}
          onModelChange={(model) => setSettings((current) => ({ ...current, model }))}
        />

        {dragging && (
          <div className="drop-overlay">
            <div><span><UploadCloud size={32} /></span><h3>Add to your research space</h3><p>Drop PDFs, DOCX files, notes, or data files to build your vector index.</p></div>
          </div>
        )}
      </main>

      <div className="context-panel-wrap">
        <ContextPanel
          sources={sources}
          settings={settings}
          onFiles={(files) => { void handleFiles(files); }}
          onToggleSource={toggleSource}
          onRemoveSource={removeSource}
          onSettingToggle={toggleSetting}
          onEditPrompt={() => setSettingsOpen(true)}
          onClose={() => setContextOpen(false)}
        />
      </div>
      <button className="context-overlay" onClick={() => setContextOpen(false)} aria-label="Close research space overlay" />

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onClose={() => setSettingsOpen(false)}
          onSave={(updated) => {
            setSettings(updated);
            setSettingsOpen(false);
            notify(updated.apiKey.trim()
              ? 'Settings saved. Your API key stays on this device.'
              : 'Settings saved. Add an OpenAI API key to enable indexing and chat.');
          }}
        />
      )}

      {toast && (
        <div className="toast" key={toast.id} role="status">
          <CheckCircle2 size={19} />
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={16} /></button>
        </div>
      )}
    </div>
  );
}

export default App;
