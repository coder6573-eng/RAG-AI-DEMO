import { useEffect, useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import type { AgentSettings } from '../types';
import { defaultSettings } from '../data';

type SettingsModalProps = {
  settings: AgentSettings;
  onSave: (settings: AgentSettings) => void;
  onClose: () => void;
};

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState(settings);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-header">
          <div className="modal-title-icon"><SlidersHorizontal size={20} /></div>
          <div><h2 id="settings-title">Agent settings</h2><p>Shape how Axiom thinks, searches, and explains.</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={20} /></button>
        </header>

        <div className="modal-body">
          <section className="modal-section">
            <div className="modal-label"><label htmlFor="system-prompt">System prompt</label><span>CUSTOM INSTRUCTIONS</span></div>
            <div className="prompt-input-wrap">
              <Sparkles size={17} />
              <textarea
                id="system-prompt"
                value={draft.systemPrompt}
                onChange={(event) => setDraft({ ...draft, systemPrompt: event.target.value })}
                rows={5}
              />
              <small>{draft.systemPrompt.length} characters</small>
            </div>
            <p className="field-help">Set Axiom’s role, teaching approach, and rules for using evidence.</p>
          </section>

          <section className="modal-section">
            <div className="modal-label"><label>Response style</label></div>
            <div className="response-styles">
              {(['Simple', 'Balanced', 'Technical'] as const).map((style) => (
                <button
                  key={style}
                  className={draft.responseStyle === style ? 'selected' : ''}
                  onClick={() => setDraft({ ...draft, responseStyle: style })}
                >
                  <span>{style}</span>
                  <small>{style === 'Simple' ? 'Clear & accessible' : style === 'Balanced' ? 'Detail + intuition' : 'Precise & advanced'}</small>
                  {draft.responseStyle === style && <Check size={14} />}
                </button>
              ))}
            </div>
          </section>

          <section className="modal-section creativity-section">
            <div className="modal-label"><label htmlFor="creativity">Creative flexibility</label><output>{draft.creativity.toFixed(1)}</output></div>
            <input
              id="creativity"
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={draft.creativity}
              style={{ '--range-progress': `${draft.creativity * 100}%` } as React.CSSProperties}
              onChange={(event) => setDraft({ ...draft, creativity: Number(event.target.value) })}
            />
            <div className="range-labels"><span>Focused & precise</span><span>Imaginative & exploratory</span></div>
          </section>

          <section className="modal-section modal-toggles">
            <div><span><strong>Ground answers in sources</strong><small>Prioritise evidence from selected documents.</small></span><button className={`toggle ${draft.documentSearch ? 'on' : ''}`} role="switch" aria-checked={draft.documentSearch} onClick={() => setDraft({ ...draft, documentSearch: !draft.documentSearch })}><span /></button></div>
            <div><span><strong>Allow live web search</strong><small>Supplement answers with current online information.</small></span><button className={`toggle ${draft.webSearch ? 'on' : ''}`} role="switch" aria-checked={draft.webSearch} onClick={() => setDraft({ ...draft, webSearch: !draft.webSearch })}><span /></button></div>
            <div><span><strong>Include inline citations</strong><small>Attach visible references to supported claims.</small></span><button className={`toggle ${draft.citations ? 'on' : ''}`} role="switch" aria-checked={draft.citations} onClick={() => setDraft({ ...draft, citations: !draft.citations })}><span /></button></div>
          </section>
        </div>

        <footer className="modal-footer">
          <button className="reset-button" onClick={() => setDraft(defaultSettings)}><RotateCcw size={15} /> Reset defaults</button>
          <div><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" onClick={() => onSave(draft)}><Check size={16} /> Save changes</button></div>
        </footer>
      </section>
    </div>
  );
}
