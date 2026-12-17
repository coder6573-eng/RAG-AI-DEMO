import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  Globe2,
  LoaderCircle,
  Microscope,
  Paperclip,
  X,
} from 'lucide-react';
import type { Source } from '../types';

type ComposerProps = {
  draft: string;
  attachments: Source[];
  webSearch: boolean;
  deepResearch: boolean;
  model: string;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  onToggleWeb: () => void;
  onToggleDeepResearch: () => void;
  onModelChange: (model: string) => void;
};

const models = [
  { id: 'gpt-4o-mini', name: 'Axiom Swift', description: 'Fast, efficient research' },
  { id: 'gpt-4.1-mini', name: 'Axiom Scholar', description: 'Balanced reasoning and detail' },
  { id: 'gpt-4.1', name: 'Axiom Deep', description: 'Deep analysis for complex questions' },
];

export function Composer({
  draft,
  attachments,
  webSearch,
  deepResearch,
  model,
  busy,
  onDraftChange,
  onSubmit,
  onFiles,
  onRemoveAttachment,
  onToggleWeb,
  onToggleDeepResearch,
  onModelChange,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const [modelOpen, setModelOpen] = useState(false);
  const selectedModel = models.find((item) => item.id === model) ?? models[0];

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 168)}px`;
    }
  }, [draft]);

  useEffect(() => {
    const closeMenu = (event: MouseEvent) => {
      if (!modelMenuRef.current?.contains(event.target as Node)) setModelOpen(false);
    };
    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (draft.trim() && !busy) onSubmit();
    }
  };

  return (
    <div className="composer-area">
      <div className={`composer ${draft ? 'has-text' : ''}`}>
        {attachments.length > 0 && (
          <div className="attachment-row">
            {attachments.map((file) => (
              <div className="attachment-chip" key={file.id}>
                <span><FileText size={17} /></span>
                <div><strong>{file.name}</strong><small>{file.kind} · {file.chunkCount ?? 0} indexed chunks</small></div>
                <button onClick={() => onRemoveAttachment(file.id)} aria-label={`Remove ${file.name}`}><X size={15} /></button>
              </div>
            ))}
          </div>
        )}
        <textarea
          ref={textareaRef}
          rows={1}
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about your documents, or explore something new…"
          aria-label="Message Axiom"
        />
        <div className="composer-toolbar">
          <div className="composer-tools">
            <input
              ref={fileRef}
              type="file"
              hidden
              multiple
              accept=".pdf,.docx,.txt,.md,.csv,.json,.xml,.html,.htm"
              onChange={(event) => {
                if (event.target.files) onFiles(event.target.files);
                event.target.value = '';
              }}
            />
            <button className="attach-button" onClick={() => fileRef.current?.click()} title="Add sources" aria-label="Add sources">
              <Paperclip size={19} />
            </button>
            <span className="tool-divider" />
            <button className={`tool-button ${webSearch ? 'active' : ''}`} onClick={onToggleWeb}>
              <Globe2 size={17} /><span>Web search</span>{webSearch && <i />}
            </button>
            <button
              className={`tool-button ${deepResearch ? 'active' : ''}`}
              onClick={onToggleDeepResearch}
            >
              <Microscope size={17} /><span>Deep research</span>{deepResearch && <i />}
            </button>
          </div>
          <div className="composer-actions">
            <div className="model-picker" ref={modelMenuRef}>
              {modelOpen && (
                <div className="model-menu">
                  <div className="model-menu-label">OPENAI MODEL</div>
                  {models.map((item) => (
                    <button key={item.id} onClick={() => { onModelChange(item.id); setModelOpen(false); }}>
                      <span><strong>{item.name}</strong><small>{item.description}</small></span>
                      {selectedModel.id === item.id && <Check size={17} />}
                    </button>
                  ))}
                </div>
              )}
              <button className="model-button" onClick={() => setModelOpen((value) => !value)}>
                <span>{selectedModel.name}</span><ChevronDown size={15} />
              </button>
            </div>
            <button
              className="send-button"
              disabled={!draft.trim() || busy}
              onClick={onSubmit}
              aria-label="Send message"
              title={busy ? 'Axiom is working…' : 'Send message'}
            >
              {busy ? <LoaderCircle className="spin" size={21} /> : <ArrowUp size={21} strokeWidth={2.2} />}
            </button>
          </div>
        </div>
      </div>
      <div className="composer-note">
        <span>Your API key stays on this device</span><i />Answers can make mistakes. Verify important information.
      </div>
    </div>
  );
}
