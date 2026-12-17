import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { defaultSettings } from '../data';
import { validateOpenAIKey } from '../services/ragEngine';
import type { AgentSettings } from '../types';

type SettingsModalProps = {
  settings: AgentSettings;
  onSave: (settings: AgentSettings) => void;
  onClose: () => void;
};

const models = [
  { id: 'gpt-4o-mini', name: 'GPT-4o mini', note: 'Fast and efficient' },
  { id: 'gpt-4.1-mini', name: 'GPT-4.1 mini', note: 'Strong reasoning, great value' },
  { id: 'gpt-4.1', name: 'GPT-4.1', note: 'Deepest analysis' },
];

type KeyState = 'idle' | 'testing' | 'valid' | 'invalid';

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<AgentSettings>(settings);
  const [showKey, setShowKey] = useState(false);
  const [keyState, setKeyState] = useState<KeyState>('idle');
  const [keyMessage, setKeyMessage] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const update = <K extends keyof AgentSettings>(key: K, value: AgentSettings[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    if (key === 'apiKey') {
      setKeyState('idle');
      setKeyMessage('');
    }
  };

  const testKey = async () => {
    if (!draft.apiKey.trim()) {
      setKeyState('invalid');
      setKeyMessage('Enter an OpenAI API key first.');
      return;
    }
    setKeyState('testing');
    setKeyMessage('Checking your key with OpenAI…');
    try {
      await validateOpenAIKey(draft.apiKey);
      setKeyState('valid');
      setKeyMessage('Key verified. Embeddings, retrieval, and answers are ready.');
    } catch (error) {
      setKeyState('invalid');
      setKeyMessage(error instanceof Error ? error.message : 'The key could not be verified.');
    }
  };

  const save = () => {
    onSave({
      ...draft,
      apiKey: draft.apiKey.trim(),
      model: draft.model.trim() || 'gpt-4o-mini',
    });
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="modal-header">
          <div className="modal-title-icon"><SlidersHorizontal size={20} /></div>
          <div><h2 id="settings-title">Agent settings</h2><p>Connect OpenAI and tune how Axiom researches.</p></div>
          <button className="icon-button" onClick={onClose} aria-label="Close settings"><X size={20} /></button>
        </header>

        <div className="modal-body">
          <section className="modal-section api-connection-section">
            <div className="modal-label">
              <label htmlFor="api-key">OpenAI API key</label>
              <span className={keyState === 'valid' ? 'key-state valid' : 'key-state'}>
                {keyState === 'valid' ? 'CONNECTED' : 'REQUIRED FOR RAG'}
              </span>
            </div>
            <div className="api-key-input">
              <KeyRound size={17} />
              <input
                id="api-key"
                type={showKey ? 'text' : 'password'}
                value={draft.apiKey}
                onChange={(event) => update('apiKey', event.target.value)}
                placeholder="sk-…"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? 'Hide API key' : 'Show API key'}>
                {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
            <div className="key-actions">
              <button className="test-key-button" type="button" onClick={() => { void testKey(); }} disabled={keyState === 'testing'}>
                {keyState === 'testing' ? <LoaderCircle className="spin" size={15} /> : <KeyRound size={15} />}
                {keyState === 'testing' ? 'Testing…' : 'Test connection'}
              </button>
              <span className={`key-message ${keyState}`} role="status">{keyMessage}</span>
            </div>
            <p className="api-security-note">
              Your key is stored only in this app on this device and is sent directly to OpenAI. Indexing and answers do not work without it.
            </p>

            <label className="model-select-field" htmlFor="answer-model">
              Answer model
              <select id="answer-model" value={draft.model} onChange={(event) => update('model', event.target.value)}>
                {models.map((model) => (
                  <option value={model.id} key={model.id}>{model.name} — {model.note}</option>
                ))}
              </select>
            </label>
            <p className="field-help">Embeddings always use OpenAI text-embedding-3-small. The selected model writes the final answer.</p>
          </section>

          <section className="modal-section">
            <div className="modal-label"><label htmlFor="system-prompt">System prompt</label><span>CUSTOM INSTRUCTIONS</span></div>
            <div className="prompt-input-wrap">
              <Sparkles size={17} />
              <textarea id="system-prompt" value={draft.systemPrompt} onChange={(event) => update('systemPrompt', event.target.value)} rows={5} />
              <small>{draft.systemPrompt.length} characters</small>
            </div>
            <p className="field-help">Set Axiom’s role, teaching approach, and rules for using evidence.</p>
          </section>

          <section className="modal-section">
            <div className="modal-label"><label>Response style</label></div>
            <div className="response-styles">
              {(['Simple', 'Balanced', 'Technical'] as const).map((style) => (
                <button key={style} className={draft.responseStyle === style ? 'selected' : ''} onClick={() => update('responseStyle', style)}>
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
              style={{ '--range-progress': `${draft.creativity * 100}%` } as CSSProperties}
              onChange={(event) => update('creativity', Number(event.target.value))}
            />
            <div className="range-labels"><span>Focused & precise</span><span>Imaginative & exploratory</span></div>
          </section>

          <section className="modal-section modal-toggles">
            <div>
              <span><strong>Ground answers in documents</strong><small>Retrieve matching chunks from your local vector index.</small></span>
              <button className={`toggle ${draft.documentSearch ? 'on' : ''}`} role="switch" aria-checked={draft.documentSearch} onClick={() => update('documentSearch', !draft.documentSearch)}><span /></button>
            </div>
            <div>
              <span><strong>Allow live web search</strong><small>Let OpenAI search the web when your documents are not enough.</small></span>
              <button className={`toggle ${draft.webSearch ? 'on' : ''}`} role="switch" aria-checked={draft.webSearch} onClick={() => update('webSearch', !draft.webSearch)}><span /></button>
            </div>
            <div>
              <span><strong>Include inline citations</strong><small>Show retrieved document excerpts and web sources under answers.</small></span>
              <button className={`toggle ${draft.citations ? 'on' : ''}`} role="switch" aria-checked={draft.citations} onClick={() => update('citations', !draft.citations)}><span /></button>
            </div>
            <div>
              <span><strong>Deep research mode</strong><small>Retrieve more evidence and write a longer, structured answer.</small></span>
              <button className={`toggle ${draft.deepResearch ? 'on' : ''}`} role="switch" aria-checked={draft.deepResearch} onClick={() => update('deepResearch', !draft.deepResearch)}><span /></button>
            </div>
          </section>
        </div>

        <footer className="modal-footer">
          <button className="reset-button" onClick={() => setDraft({ ...defaultSettings, apiKey: draft.apiKey })}>
            <RotateCcw size={15} /> Reset defaults
          </button>
          <div>
            <button className="secondary-button" onClick={onClose}>Cancel</button>
            <button className="primary-button" onClick={save}><Check size={16} /> Save changes</button>
          </div>
        </footer>
      </section>
    </div>
  );
}
