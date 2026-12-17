import { useRef } from 'react';
import {
  BookOpenCheck,
  Check,
  Database,
  FileText,
  Globe2,
  Microscope,
  PencilLine,
  Plus,
  Quote,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import type { AgentSettings, Source } from '../types';

type ContextPanelProps = {
  sources: Source[];
  settings: AgentSettings;
  onFiles: (files: FileList | File[]) => void;
  onToggleSource: (id: string) => void;
  onRemoveSource: (id: string) => void;
  onSettingToggle: (key: 'webSearch' | 'documentSearch' | 'citations' | 'deepResearch') => void;
  onEditPrompt: () => void;
  onClose: () => void;
};

const modelNames: Record<string, string> = {
  'gpt-4o-mini': 'GPT-4o mini',
  'gpt-4.1-mini': 'GPT-4.1 mini',
  'gpt-4.1': 'GPT-4.1',
};

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={onChange}
    ><span>{checked && <Check size={9} strokeWidth={3} />}</span></button>
  );
}

function sourceMeta(source: Source): string {
  if (source.status === 'indexing') return `Indexing… ${source.progress ?? 0}%`;
  if (source.status === 'error') return source.error || 'Indexing failed';
  if (source.status === 'ready') return `${source.kind} · ${(source.chunkCount ?? 0).toLocaleString()} chunks`;
  return `${source.kind} · ${source.size}`;
}

export function ContextPanel({
  sources,
  settings,
  onFiles,
  onToggleSource,
  onRemoveSource,
  onSettingToggle,
  onEditPrompt,
  onClose,
}: ContextPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const activeSources = sources.filter((source) => source.enabled && source.status === 'ready').length;
  const totalChunks = sources.reduce((total, source) => total + (source.chunkCount ?? 0), 0);

  return (
    <aside className="context-panel">
      <div className="context-header">
        <div><span className="status-dot" /><h2>Research space</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Close research space"><X size={18} /></button>
      </div>

      <div className="context-scroll">
        <section className="context-section sources-section">
          <div className="section-label">
            <span>KNOWLEDGE SOURCES <b>{sources.length}</b></span>
            <button onClick={() => fileRef.current?.click()} aria-label="Add knowledge source"><Plus size={16} /></button>
          </div>
          <input
            type="file"
            hidden
            multiple
            ref={fileRef}
            accept=".pdf,.docx,.txt,.md,.csv,.json,.xml,.html,.htm"
            onChange={(event) => {
              if (event.target.files) onFiles(event.target.files);
              event.target.value = '';
            }}
          />
          <div className="source-list">
            {sources.map((source) => (
              <div className={`source-item ${!source.enabled ? 'disabled' : ''} ${source.status}`} key={source.id}>
                <span className={`file-icon file-${source.kind.toLowerCase()}`}><FileText size={17} /></span>
                <div className="source-info">
                  <strong title={source.name}>{source.name}</strong>
                  <span className={source.status === 'error' ? 'source-error-text' : ''} title={sourceMeta(source)}>{sourceMeta(source)}</span>
                  {source.status === 'indexing' && (
                    <span className="source-progress" aria-hidden="true"><i style={{ width: `${source.progress ?? 0}%` }} /></span>
                  )}
                </div>
                <button
                  className="source-enabled"
                  onClick={() => onToggleSource(source.id)}
                  aria-label={`${source.enabled ? 'Exclude' : 'Include'} ${source.name}`}
                  title={source.enabled ? 'Exclude from answers' : 'Include in answers'}
                >
                  {source.enabled ? <Check size={12} /> : <Plus size={12} />}
                </button>
                <button className="source-remove" onClick={() => onRemoveSource(source.id)} aria-label={`Remove ${source.name}`} title="Remove source"><X size={12} /></button>
              </div>
            ))}
            {sources.length === 0 && (
              <div className="source-empty">
                <span><Database size={19} /></span>
                <strong>No sources yet</strong>
                <p>Add a PDF, DOCX, note, or data file. Axiom will chunk and embed it into a private vector index.</p>
              </div>
            )}
          </div>
          <button className="add-source-button" onClick={() => fileRef.current?.click()}>
            <UploadCloud size={17} />
            <span><strong>Add a source</strong><small>PDF, DOCX, TXT, MD, CSV, JSON, HTML up to 25 MB</small></span>
            <Plus size={15} />
          </button>
        </section>

        <section className="context-section agent-section">
          <div className="section-label"><span>AGENT TOOLS</span></div>
          <div className="setting-row">
            <span className="setting-icon"><Globe2 size={17} /></span>
            <div><strong>Web search</strong><small>Find current information</small></div>
            <Toggle checked={settings.webSearch} onChange={() => onSettingToggle('webSearch')} label="Web search" />
          </div>
          <div className="setting-row">
            <span className="setting-icon"><Database size={17} /></span>
            <div><strong>Document search</strong><small>Search selected sources</small></div>
            <Toggle checked={settings.documentSearch} onChange={() => onSettingToggle('documentSearch')} label="Document search" />
          </div>
          <div className="setting-row">
            <span className="setting-icon"><Quote size={17} /></span>
            <div><strong>Inline citations</strong><small>Show supporting evidence</small></div>
            <Toggle checked={settings.citations} onChange={() => onSettingToggle('citations')} label="Inline citations" />
          </div>
          <div className="setting-row">
            <span className="setting-icon"><Microscope size={17} /></span>
            <div><strong>Deep research</strong><small>More evidence, longer answer</small></div>
            <Toggle checked={settings.deepResearch} onChange={() => onSettingToggle('deepResearch')} label="Deep research" />
          </div>
        </section>

        <section className="context-section prompt-section">
          <div className="section-label">
            <span>SYSTEM PROMPT</span>
            <button onClick={onEditPrompt} aria-label="Edit system prompt"><PencilLine size={14} /></button>
          </div>
          <button className="prompt-card" onClick={onEditPrompt}>
            <span className="prompt-card-top"><span><BookOpenCheck size={16} /></span><strong>Curious science mentor</strong><i>ACTIVE</i></span>
            <p>{settings.systemPrompt}</p>
            <span className="prompt-card-footer">{settings.responseStyle} · {modelNames[settings.model] || settings.model} <PencilLine size={12} /></span>
          </button>
        </section>

        <div className="grounding-note">
          <ShieldCheck size={18} />
          <div>
            <strong>Grounded by design</strong>
            <p>{totalChunks.toLocaleString()} chunks are indexed on this device. Answers cite the evidence they use.</p>
          </div>
        </div>
      </div>

      <div className="context-footer">
        <span><Database size={14} /> {activeSources} of {sources.length} sources active</span>
        <span className="ready-badge"><i /> LOCAL INDEX</span>
      </div>
    </aside>
  );
}
