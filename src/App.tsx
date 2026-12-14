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
import type { AgentSettings, Conversation, Message, Source } from './types';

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

  const handleFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const valid = incoming.filter((file) => file.size <= 25 * 1024 * 1024);
    if (valid.length < incoming.length) notify('Some files were skipped. The maximum file size is 25 MB.');
    if (!valid.length) return;

    const added = valid.map((file, index): Source => ({
      id: `source-${Date.now()}-${index}`,
      name: file.name,
      size: formatFileSize(file.size),
      kind: file.name.split('.').pop()?.toUpperCase() || 'FILE',
      enabled: true,
    }));
    setSources((current) => [...added, ...current]);
    setAttachments((current) => [...current, ...added]);
    if (valid.length === incoming.length) notify(`${added.length} ${added.length === 1 ? 'source' : 'sources'} added to your research space.`);
  };

  const sendMessage = () => {
    const content = draft.trim();
    if (!content) return;

    const timestamp = Date.now();
    const userMessage: Message = { id: `user-${timestamp}`, role: 'user', content };
    const previewMessage: Message = {
      id: `assistant-${timestamp}`,
      role: 'assistant',
      preview: true,
      content: `Your question is ready for Axiom’s research pipeline. Once the AI engine is connected, this space will combine your selected documents${settings.webSearch ? ', live web results' : ''}, and ${settings.responseStyle.toLowerCase()} explanations into a clear answer${settings.citations ? ' with evidence you can inspect' : ''}.`,
    };

    if (activeConversation) {
      setConversations((current) => current.map((conversation) => (
        conversation.id === activeConversation.id
          ? { ...conversation, messages: [...conversation.messages, userMessage, previewMessage] }
          : conversation
      )));
    } else {
      const id = `exploration-${timestamp}`;
      const title = content.length > 36 ? `${content.slice(0, 36).trim()}…` : content;
      setConversations((current) => [{
        id,
        title,
        group: 'Today',
        messages: [userMessage, previewMessage],
      }, ...current]);
      setActiveId(id);
    }
    setDraft('');
    setAttachments([]);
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
              <span><i /> Research workspace</span>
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
          onClose={() => setSettingsOpen(false)}
          onSave={(updated) => {
            setSettings(updated);
            setSettingsOpen(false);
            notify('Agent settings saved. Axiom is ready to explore.');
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
