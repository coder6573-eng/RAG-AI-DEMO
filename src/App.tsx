import { useCallback, useEffect, useState } from 'react';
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
import type { AgentSettings, Conversation, Message, Source, AIConnection } from './types';

const defaultConnection: AIConnection = {
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  apiKey: '',
  embeddingModel: 'text-embedding-3-small',
};

const RAG_API = import.meta.env.VITE_RAG_API_URL || 'http://127.0.0.1:8787';

const formatFileSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function App() {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sources, setSources] = useState<Source[]>(initialSources);
  const [attachments, setAttachments] = useState<Source[]>([]);
  const [settings, setSettings] = useState<AgentSettings>(defaultSettings);
  const [connection, setConnection] = useState<AIConnection>(defaultConnection);
  const [draft, setDraft] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(() => window.innerWidth > 1180);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  const activeConversation = conversations.find((item) => item.id === activeId) ?? null;
  const notify = useCallback((message: string) => setToast({ message, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${RAG_API}/api/documents`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('RAG service unavailable')))
      .then((payload) => {
        if (cancelled || !Array.isArray(payload.documents)) return;
        setSources(payload.documents.map((document: { id: string; name: string; characters: number }) => ({
          id: document.id, name: document.name, size: `${document.characters.toLocaleString()} chars`,
          kind: document.name.split('.').pop()?.toUpperCase() || 'TEXT', enabled: true,
        })));
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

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
    const supported = new Set(['txt', 'md', 'csv', 'json', 'html', 'htm', 'xml']);
    const valid = incoming.filter((file) => file.size <= 25 * 1024 * 1024 && supported.has(file.name.split('.').pop()?.toLowerCase() || ''));
    if (valid.length < incoming.length) notify('Skipped unsupported files. Use TXT, MD, CSV, JSON, HTML or XML (max 25 MB).');
    if (!valid.length) return;
    for (const file of valid) {
      const localId = `source-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      try {
        const response = await fetch(`${RAG_API}/api/ingest`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name, text: await file.text(),
            provider: { baseUrl: connection.baseUrl.trim(), apiKey: connection.apiKey.trim(), embeddingModel: connection.embeddingModel.trim() },
          }),
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || 'Document indexing failed.');
        const added: Source = {
          id: payload.document.id, name: file.name, size: formatFileSize(file.size),
          kind: file.name.split('.').pop()?.toUpperCase() || 'TEXT', enabled: true,
        };
        setSources((current) => [added, ...current.filter((item) => item.name !== file.name)]);
        setAttachments((current) => [added, ...current]);
        notify(`${file.name}: indexed ${payload.chunkCount} chunks ${payload.embedded ? 'with embeddings.' : 'using keyword retrieval.'}`);
      } catch (error) {
        notify(error instanceof Error ? error.message : `Could not index ${file.name}.`);
      }
    }
  };

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content) return;

    const timestamp = Date.now();
    const conversationId = activeConversation?.id ?? `exploration-${timestamp}`;
    const assistantId = `assistant-${timestamp}`;
    const userMessage: Message = { id: `user-${timestamp}`, role: 'user', content };
    const pendingMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: connection.apiKey.trim() ? 'Axiom is thinking…' : (settings.documentSearch && sources.some((source) => source.enabled) ? 'Searching your knowledge base…' : 'Connect an AI provider in Agent settings to enable live responses.'),
    };

    if (activeConversation) {
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? { ...conversation, messages: [...conversation.messages, userMessage, pendingMessage] }
          : conversation
      )));
    } else {
      const title = content.length > 36 ? `${content.slice(0, 36).trim()}…` : content;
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

    if (!connection.apiKey.trim() && !(settings.documentSearch && sources.some((source) => source.enabled))) return;

    try {
      const enabledSources = sources.filter((source) => source.enabled);
      if (settings.documentSearch && enabledSources.length > 0) {
        const ragResponse = await fetch(`${RAG_API}/api/query`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: content, temperature: settings.creativity,
            provider: { baseUrl: connection.baseUrl.trim(), apiKey: connection.apiKey.trim(), model: connection.model.trim(), embeddingModel: connection.embeddingModel.trim() },
            documentIds: enabledSources.map((source) => source.id),
            history: (conversations.find((item) => item.id === conversationId)?.messages ?? []).filter((item) => !item.preview).slice(-8),
          }),
        });
        const ragPayload = await ragResponse.json();
        if (!ragResponse.ok) throw new Error(ragPayload.error || 'RAG request failed.');
        const sourceLines = (ragPayload.sources || []).map((source: { id: string; title: string; chunk: number }) => `[${source.id}] ${source.title}, chunk ${source.chunk}`).join('\n');
        const groundedAnswer = ragPayload.answer + (sourceLines ? '\n\nSources:\n' + sourceLines : '');
        setConversations((current) => current.map((conversation) => conversation.id === conversationId
          ? { ...conversation, messages: conversation.messages.map((item) => item.id === assistantId ? { ...item, content: groundedAnswer } : item) }
          : conversation));
        return;
      }
      const baseUrl = connection.baseUrl.trim().replace(/\/+$/, '');
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${connection.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: connection.model.trim(),
          temperature: settings.creativity,
          messages: [
            { role: 'system', content: settings.systemPrompt },
            ...((conversations.find((item) => item.id === conversationId)?.messages ?? [])
              .filter((message) => !message.preview)
              .slice(-12)
              .map((message) => ({ role: message.role, content: message.content }))),
            { role: 'user', content },
          ],
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        const detail = payload?.error?.message || `API request failed (HTTP ${response.status}).`;
        throw new Error(detail);
      }
      const answer = payload?.choices?.[0]?.message?.content;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('The provider returned an empty response.');
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? { ...conversation, messages: conversation.messages.map((message) => message.id === assistantId ? { ...message, content: answer.trim() } : message) }
          : conversation
      )));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not reach the AI provider.';
      setConversations((current) => current.map((conversation) => (
        conversation.id === conversationId
          ? { ...conversation, messages: conversation.messages.map((item) => item.id === assistantId ? { ...item, content: `Connection error: ${message} Check the API endpoint, model name, key, and provider CORS support.` } : item) }
          : conversation
      )));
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

  const toggleSetting = (key: 'webSearch' | 'documentSearch' | 'citations') => {
    setSettings((current) => ({ ...current, [key]: !current[key] }));
  };

  const toggleSource = (id: string) => {
    setSources((current) => current.map((source) => source.id === id ? { ...source, enabled: !source.enabled } : source));
  };

  const removeSource = (id: string) => {
    setSources((current) => current.filter((source) => source.id !== id));
    setAttachments((current) => current.filter((source) => source.id !== id));
  };

  const shareConversation = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify(activeConversation ? 'Conversation link copied to your clipboard.' : 'Workspace link copied to your clipboard.');
    } catch {
      notify('Sharing is ready to connect to your backend.');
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
          handleFiles(event.dataTransfer.files);
        }}
      >
        <header className="main-header">
          <div className="main-header-left">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Menu size={20} /></button>
            <div className="header-title">
              <h2>{activeConversation?.title || 'New exploration'}</h2>
              <span><i /> {connection.apiKey.trim() ? `AI connected · ${connection.model}` : 'Research workspace · AI not connected'}</span>
            </div>
          </div>
          <div className="header-actions">
            <button className="exhibition-button" onClick={toggleExhibition}>
              {immersive ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              <span>{immersive ? 'Exit exhibition' : 'Exhibition mode'}</span>
            </button>
            <button className="icon-button header-icon" onClick={shareConversation} aria-label="Share conversation" title="Share"><Share2 size={18} /></button>
            <button className="icon-button header-icon" onClick={() => setSettingsOpen(true)} aria-label="Agent settings" title="Agent settings"><Settings2 size={18} /></button>
            <button className={`icon-button header-icon context-toggle ${contextOpen ? 'active' : ''}`} onClick={() => setContextOpen((value) => !value)} aria-label="Toggle research space" title="Research space"><PanelRight size={19} /></button>
          </div>
        </header>

        <section className={`chat-scroll ${activeConversation ? 'has-messages' : ''}`}>
          {activeConversation ? <ChatMessages messages={activeConversation.messages} onNotify={notify} /> : <Welcome onPrompt={handlePrompt} />}
        </section>

        <Composer
          draft={draft}
          attachments={attachments}
          webSearch={settings.webSearch}
          onDraftChange={setDraft}
          onSubmit={sendMessage}
          onFiles={handleFiles}
          onRemoveAttachment={(id) => setAttachments((current) => current.filter((file) => file.id !== id))}
          onToggleWeb={() => toggleSetting('webSearch')}
        />

        {dragging && (
          <div className="drop-overlay">
            <div><span><UploadCloud size={30} /></span><h3>Add to your research space</h3><p>Drop PDFs, notes, documents, or data files here.</p></div>
          </div>
        )}
      </main>

      <div className="context-panel-wrap">
        <ContextPanel
          sources={sources}
          settings={settings}
          onFiles={handleFiles}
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
          connection={connection}
          onClose={() => setSettingsOpen(false)}
          onSave={(updated, updatedConnection) => {
            setSettings(updated);
            setConnection(updatedConnection);
            setSettingsOpen(false);
            notify(updatedConnection.apiKey.trim() ? 'Settings saved. AI connection configured for this session.' : 'Agent settings saved. Add an API key to enable AI responses.');
          }}
        />
      )}

      {toast && (
        <div className="toast" key={toast.id} role="status">
          <CheckCircle2 size={18} />
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></button>
        </div>
      )}
    </div>
  );
}

export default App;
