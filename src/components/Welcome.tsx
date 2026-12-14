import {
  ArrowUpRight,
  Atom,
  BookOpen,
  FileSearch,
  FlaskConical,
  Globe2,
  Lightbulb,
  Sparkles,
} from 'lucide-react';

const suggestions = [
  {
    icon: Lightbulb,
    title: 'Explain a concept',
    prompt: 'How does quantum entanglement work?',
    className: 'mint',
  },
  {
    icon: FileSearch,
    title: 'Explore a document',
    prompt: 'Summarize the key findings in my research document.',
    className: 'blue',
  },
  {
    icon: Globe2,
    title: 'Investigate a topic',
    prompt: 'What are the latest breakthroughs in renewable energy?',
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
};

export function Welcome({ onPrompt }: WelcomeProps) {
  return (
    <div className="welcome">
      <div className="welcome-orbit" aria-hidden="true">
        <span className="orbit-ring orbit-ring-one" />
        <span className="orbit-ring orbit-ring-two" />
        <span className="orbit-core"><Atom size={25} strokeWidth={1.7} /></span>
        <i className="orbit-dot orbit-dot-one" />
        <i className="orbit-dot orbit-dot-two" />
      </div>
      <div className="welcome-eyebrow"><Sparkles size={13} /> A SPACE FOR CURIOUS MINDS</div>
      <h1>What will we <span>discover</span> today?</h1>
      <p className="welcome-copy">
        Ask big questions. Explore your documents. Find answers<br className="desktop-break" /> grounded in science and connected to the world.
      </p>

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
        <span><BookOpen size={14} /> Grounded in your sources</span>
        <i />
        <span><Globe2 size={14} /> Connected to the web</span>
        <i />
        <span><FlaskConical size={14} /> Built for exploration</span>
      </div>
    </div>
  );
}
