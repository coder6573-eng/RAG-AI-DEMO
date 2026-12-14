import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  FileText,
  Globe2,
  Microscope,
  Paperclip,
  X,
} from 'lucide-react';
import type { Source } from '../types';

type ComposerProps = {
  draft: string;
  attachments: Source[];
  webSearch: boolean;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onFiles: (files: FileList | File[]) => void;
  onRemoveAttachment: (id: string) => void;
  onToggleWeb: () => void;
};

const models = [
  { name: 'Axiom Scholar', description: 'Thoughtful, grounded answers' },
  { name: 'Axiom Swift', description: 'Quick explanations and ideas' },
  { name: 'Axiom Deep', description: 'Extended research workflows' },
];

export function Composer({
  draft,
  attachments,
  webSearch,
  onDraftChange,
  onSubmit,
  onFiles,
  onRemoveAttachment,
  onToggleWeb,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const [deepResearch, setDeepResearch] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [model, setModel] = useState(models[0]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.min(textarea.scrollHeight, 150)}px`;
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
      if (draft.trim()) onSubmit();
    }
  };

  return (
    <div className="composer-area">
      <div className={`composer ${draft ? 'has-text' : ''}`}>
        {attachments.length > 0 && (
          <div className="attachment-row">
            {attachments.map((file) => (
              <div className="attachment-chip" key={file.id}>
                <span><FileText size={16} /></span>
                <div><strong>{file.name}</strong><small>{file.kind} · {file.size}</small></div>
                <button onClick={() => onRemoveAttachment(file.id)} aria-label={`Remove ${file.name}`}><X size={14} /></button>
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
          placeholder="Ask a question, or drop a file to explore…"
          aria-label="Message Axiom"
        />
        <div className="composer-toolbar">
          <div className="composer-tools">
            <input
              ref={fileRef}
              type="file"
              hidden
              multiple
              accept=".pdf,.txt,.md,.doc,.docx,.csv,.ppt,.pptx"
              onChange={(event) => {
                if (event.target.files) onFiles(event.target.files);
                event.target.value = '';
              }}
            />
            <button className="attach-button" onClick={() => fileRef.current?.click()} title="Add sources" aria-label="Add sources">
              <Paperclip size={18} />
            </button>
            <span className="tool-divider" />
            <button className={`tool-button ${webSearch ? 'active' : ''}`} onClick={onToggleWeb}>
              <Globe2 size={16} /><span>Web search</span>{webSearch && <i />}
            </button>
            <button
              className={`tool-button ${deepResearch ? 'active' : ''}`}
              onClick={() => setDeepResearch((value) => !value)}
            >
              <Microscope size={16} /><span>Deep research</span>{deepResearch && <i />}
            </button>
          </div>
          <div className="composer-actions">
            <div className="model-picker" ref={modelMenuRef}>
              {modelOpen && (
                <div className="model-menu">
                  <div className="model-menu-label">CHOOSE YOUR RESEARCH MODE</div>
                  {models.map((item) => (
                    <button key={item.name} onClick={() => { setModel(item); setModelOpen(false); }}>
                      <span><strong>{item.name}</strong><small>{item.description}</small></span>
                      {model.name === item.name && <Check size={16} />}
                    </button>
                  ))}
                </div>
              )}
              <button className="model-button" onClick={() => setModelOpen((value) => !value)}>
                <span>{model.name}</span><ChevronDown size={14} />
              </button>
            </div>
            <button className="send-button" disabled={!draft.trim()} onClick={onSubmit} aria-label="Send message">
              <ArrowUp size={20} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </div>
      <div className="composer-note">
        <span>Axiom is ready for your AI engine</span><i />Verify important scientific information.
      </div>
    </div>
  );
}
