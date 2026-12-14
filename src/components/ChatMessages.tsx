import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { Message } from '../types';
import { Logo } from './Logo';

type ChatMessagesProps = {
  messages: Message[];
  onNotify: (message: string) => void;
};

function AssistantMessage({ message, onNotify }: { message: Message; onNotify: (text: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<'up' | 'down' | null>(null);

  const copyAnswer = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="message assistant-message">
      <div className="assistant-avatar"><Logo compact /></div>
      <div className="message-body">
        <div className="assistant-name">
          <strong>Axiom</strong>
          <span>Science companion</span>
          {message.preview && <b>INTERFACE PREVIEW</b>}
        </div>
        <p>{message.content}</p>
        {message.bullets && (
          <ul className="answer-points">
            {message.bullets.map((bullet, index) => (
              <li key={bullet}><span>{index + 1}</span><p>{bullet}</p></li>
            ))}
          </ul>
        )}
        {message.citations && (
          <div className="citation-block">
            <div className="citation-heading"><FileText size={14} /> Sources</div>
            <div className="citation-list">
              {message.citations.map((citation, index) => (
                <a href={citation.url} target="_blank" rel="noreferrer" className="citation-card" key={citation.title}>
                  <span className="citation-number">{index + 1}</span>
                  <span><strong>{citation.title}</strong><small>{citation.publisher}</small></span>
                  <ExternalLink size={13} />
                </a>
              ))}
            </div>
          </div>
        )}
        <div className="message-actions">
          <button onClick={copyAnswer} aria-label="Copy answer" title="Copy answer">
            {copied ? <Check size={15} /> : <Copy size={15} />}{copied && <span>Copied</span>}
          </button>
          <button
            onClick={() => onNotify('Regeneration will be available when the AI engine is connected.')}
            aria-label="Regenerate answer"
            title="Regenerate answer"
          ><RefreshCw size={15} /></button>
          <span />
          <button
            className={rating === 'up' ? 'selected' : ''}
            onClick={() => { setRating('up'); onNotify('Thanks for the feedback.'); }}
            aria-label="Helpful answer"
          ><ThumbsUp size={15} /></button>
          <button
            className={rating === 'down' ? 'selected' : ''}
            onClick={() => { setRating('down'); onNotify('Thanks — your feedback helps improve Axiom.'); }}
            aria-label="Unhelpful answer"
          ><ThumbsDown size={15} /></button>
        </div>
      </div>
    </article>
  );
}

export function ChatMessages({ messages, onNotify }: ChatMessagesProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  return (
    <div className="messages-wrap">
      <div className="conversation-date"><span>EXPLORATION NOTES</span></div>
      {messages.map((message) => (
        message.role === 'user' ? (
          <article className="message user-message" key={message.id}>
            <div className="user-bubble">{message.content}</div>
            <div className="user-avatar">YOU</div>
          </article>
        ) : (
          <AssistantMessage message={message} onNotify={onNotify} key={message.id} />
        )
      ))}
      <div ref={endRef} />
    </div>
  );
}
