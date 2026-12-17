import {
  ArrowUpRight,
  Atom,
  BookOpen,
  FileSearch,
  FlaskConical,
  Globe2,
  KeyRound,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const suggestions = [
  {
    icon: FileSearch,
    title: 'Summarize a source',
    prompt: 'Summarize the key findings in my documents and list the most important supporting evidence.',
    className: 'blue',
  },
  {
    icon: BookOpen,
    title: 'Compare evidence',
    prompt: 'Compare the main arguments across my sources and explain where they agree or disagree.',
    className: 'mint',
  },
  {
    icon: Globe2,
    title: 'Investigate a topic',
    prompt: 'What are the most important recent advances in renewable energy?',
    className: 'amber',
  },
  {
    icon: FlaskConical,
    title: 'Design an experiment',
    prompt: 'Help me design a safe experiment about plant growth and light.',
    className: 'lilac',
  },
];

type WelcomeProps = {
  onPrompt: (prompt: string) => void;
  hasApiKey: boolean;
  onConnectKey: () => void;
};

export function Welcome({ onPrompt, hasApiKey, onConnectKey }: WelcomeProps) {
  return (
    <div className="welcome">
      <div className="welcome-orbit" aria-hidden="true">
        <span className="orbit-ring orbit-ring-one" />
        <span className="orbit-ring orbit-ring-two" />
        <span className="orbit-core"><Atom size={25} strokeWidth={1.7} /></span>
        <i className="orbit-dot orbit-dot-one" />
        <i className="orbit-dot orbit-dot-two" />
      </div>
      <div className="welcome-eyebrow"><Sparkles size={13} /> PRIVATE RAG RESEARCH WORKSPACE</div>
      <h1>Ask better questions of your <span>documents</span>.</h1>
      <p className="welcome-copy">
        Add PDFs, notes, or data files. Axiom splits them into passages, builds a vector index<br className="desktop-break" /> on this device, and answers with evidence you can inspect.
      </p>

      {!hasApiKey && (
        <div className="key-banner">
          <span className="key-banner-icon"><KeyRound size={20} /></span>
          <div>
            <strong>Connect OpenAI to activate the engine</strong>
            <p>Add your API key once. Embeddings, retrieval, and grounded answers run directly from this app.</p>
          </div>
          <button onClick={onConnectKey}>Add API key</button>
        </div>
      )}

      <div className="suggestion-grid">
        {suggestions.map(({ icon: Icon, title, prompt, className }) => (
          <button className="suggestion-card" key={title} onClick={() => onPrompt(prompt)}>
            <span className={`suggestion-icon ${className}`}><Icon size={20} strokeWidth={1.8} /></span>
            <span className="suggestion-content">
              <strong>{title}</strong>
              <span>{prompt}</span>
            </span>
            <ArrowUpRight className="suggestion-arrow" size={17} />
          </button>
        ))}
      </div>

      <div className="welcome-features">
        <span><ShieldCheck size={14} /> {hasApiKey ? 'API key connected' : 'Key stays on this device'}</span>
        <i />
        <span><FileSearch size={14} /> Local vector index</span>
        <i />
        <span><Globe2 size={14} /> Cited, web-ready answers</span>
      </div>
    </div>
  );
}
