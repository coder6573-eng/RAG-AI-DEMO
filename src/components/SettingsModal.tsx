import { useEffect, useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal, Sparkles, X, Eye, EyeOff, PlugZap } from 'lucide-react';
import type { AgentSettings, AIConnection } from '../types';
import { defaultSettings } from '../data';

type SettingsModalProps = {
  settings: AgentSettings;
  connection: AIConnection;
  onSave: (settings: AgentSettings, connection: AIConnection) => void;
  onClose: () => void;
};

export function SettingsModal({ settings, connection, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState(settings);
  const [connectionDraft, setConnectionDraft] = useState(connection);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const updateConnection = (field: keyof AIConnection, value: string) => {
    setConnectionDraft((current) => ({ ...current, [field]: value }));
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onMouseDown={(event) => event.stopPropagation()}>
        <header className="modal-header">
          <div className="modal-title-icon"><SlidersHorizontal size={20} /></div>
          <div><h2 id="settings-title">Agent settings</h2><p>Configure your AI engine and research behaviour.</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={20} /></button>
        </header>

        <div className="modal-body">
          <section className="modal-section api-connection-section">
            <div className="modal-label"><label>AI provider connection</label><span>{connectionDraft.apiKey.trim() ? 'KEY ADDED' : 'NOT CONNECTED'}</span></div>
            <div className="api-fields">
              <label>API base URL<input value={connectionDraft.baseUrl} onChange={(event) => updateConnection('baseUrl', event.target.value)} placeholder="https://api.openai.com/v1" autoComplete="url" /></label>
              <label>Model name<input value={connectionDraft.model} onChange={(event) => updateConnection('model', event.target.value)} placeholder="gpt-4o-mini" /></label>
              <label>Embedding model<input value={connectionDraft.embeddingModel} onChange={(event) => updateConnection("embeddingModel", event.target.value)} placeholder="text-embedding-3-small" /></label>
              <label className="api-key-field">API key
                <span className="api-key-input"><input type={showKey ? 'text' : 'password'} value={connectionDraft.apiKey} onChange={(event) => updateConnection('apiKey', event.target.value)} placeholder="Paste your provider API key" autoComplete="off" spellCheck={false} /><button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? 'Hide API key' : 'Show API key'}>{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
              </label>
            </div>
            <p className="field-help">Works with providers that support the OpenAI-compatible chat completions API. Use the provider’s exact base URL and model ID.</p>
            <p className="api-security-note"><PlugZap size={13} /> Your key stays in app memory and is sent through the local RAG service to your configured provider. Do not expose or share this device while a key is active.</p>
          </section>

          <section className="modal-section">
            <div className="modal-label"><label htmlFor="system-prompt">System prompt</label><span>CUSTOM INSTRUCTIONS</span></div>
            <div className="prompt-input-wrap">
              <Sparkles size={17} />
              <textarea id="system-prompt" value={draft.systemPrompt} onChange={(event) => setDraft({ ...draft, systemPrompt: event.target.value })} rows={5} />
              <small>{draft.systemPrompt.length} characters</small>
            </div>
            <p className="field-help">Set Axiom’s role, teaching approach, and rules for using evidence.</p>
          </section>

          <section className="modal-section">
            <div className="modal-label"><label>Response style</label></div>
            <div className="response-styles">
              {(['Simple', 'Balanced', 'Technical'] as const).map((style) => (
                <button key={style} className={draft.responseStyle === style ? 'selected' : ''} onClick={() => setDraft({ ...draft, responseStyle: style })}>
                  <span>{style}</span>
                  <small>{style === 'Simple' ? 'Clear & accessible' : style === 'Balanced' ? 'Detail + intuition' : 'Precise & advanced'}</small>
                  {draft.responseStyle === style && <Check size={14} />}
                </button>
              ))}
            </div>
          </section>

          <section className="modal-section creativity-section">
            <div className="modal-label"><label htmlFor="creativity">Creative flexibility</label><output>{draft.creativity.toFixed(1)}</output></div>
            <input id="creativity" type="range" min="0" max="1" step="0.1" value={draft.creativity} style={{ '--range-progress': `${draft.creativity * 100}%` } as React.CSSProperties} onChange={(event) => setDraft({ ...draft, creativity: Number(event.target.value) })} />
            <div className="range-labels"><span>Focused & precise</span><span>Imaginative & exploratory</span></div>
          </section>

          <section className="modal-section modal-toggles">
            <div><span><strong>Ground answers in sources</strong><small>Index uploaded text files and retrieve relevant passages.</small></span><button className={`toggle ${draft.documentSearch ? 'on' : ''}`} role="switch" aria-checked={draft.documentSearch} onClick={() => setDraft({ ...draft, documentSearch: !draft.documentSearch })}><span /></button></div>
            <div><span><strong>Allow live web search</strong><small>Web search needs a search provider integration.</small></span><button className={`toggle ${draft.webSearch ? 'on' : ''}`} role="switch" aria-checked={draft.webSearch} onClick={() => setDraft({ ...draft, webSearch: !draft.webSearch })}><span /></button></div>
            <div><span><strong>Include inline citations</strong><small>Show citations when the connected engine supplies them.</small></span><button className={`toggle ${draft.citations ? 'on' : ''}`} role="switch" aria-checked={draft.citations} onClick={() => setDraft({ ...draft, citations: !draft.citations })}><span /></button></div>
          </section>
        </div>

        <footer className="modal-footer">
          <button className="reset-button" onClick={() => { setDraft(defaultSettings); setConnectionDraft({ baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', apiKey: '', embeddingModel: 'text-embedding-3-small' }); }}><RotateCcw size={15} /> Reset defaults</button>
          <div><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" onClick={() => onSave(draft, connectionDraft)}><Check size={16} /> Save changes</button></div>
        </footer>
      </section>
    </div>
  );
}
