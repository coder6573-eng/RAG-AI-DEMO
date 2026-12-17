import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { Citation, Message } from '../types';
import { Logo } from './Logo';

type ChatMessagesProps = {
  messages: Message[];
  onNotify: (message: string) => void;
};

function AnswerBody({ content }: { content: string }) {
  const blocks = content
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  return (
    <div className="answer-body">
      {blocks.map((block, blockIndex) => {
        const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
        const isList = lines.length > 0 && lines.every((line) => /^([-*•]|\d+[.)])\s+/.test(line));
        if (isList) {
          return (
            <ul key={blockIndex}>
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>{line.replace(/^([-*•]|\d+[.)])\s+/, '')}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={blockIndex}>
            {lines.map((line, lineIndex) => (
              <span key={lineIndex}>{line}{lineIndex < lines.length - 1 && <br />}</span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function CitationCard({ citation, index }: { citation: Citation; index: number }) {
  const content = (
    <>
      <span className="citation-number">{index + 1}</span>
      <span>
        <strong>{citation.title}</strong>
        <small>{citation.publisher}</small>
        {citation.excerpt && <em className="citation-excerpt">{citation.excerpt}</em>}
      </span>
      {citation.url ? <ExternalLink size={13} /> : <FileText size={13} />}
    </>
  );

  if (citation.url) {
    return (
      <a href={citation.url} target="_blank" rel="noreferrer" className="citation-card">
        {content}
      </a>
    );
  }
  return <div className="citation-card local-citation">{content}</div>;
}

function AssistantMessage({ message, onNotify }: { message: Message; onNotify: (text: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState<'up' | 'down' | null>(null);

  if (message.pending) {
    return (
      <article className="message assistant-message pending-message">
        <div className="assistant-avatar"><Logo compact /></div>
        <div className="message-body">
          <div className="assistant-name"><strong>Axiom</strong><span>Retrieval + synthesis</span></div>
          <div className="thinking">
            <span className="thinking-dots" aria-hidden="true"><i /><i /><i /></span>
            <span>{message.content}</span>
          </div>
        </div>
      </article>
    );
  }

  const copyAnswer = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access is unavailable on this device.');
    }
  };

  return (
    <article className={`message assistant-message ${message.error ? 'error-message' : ''}`}>
      <div className="assistant-avatar"><Logo compact /></div>
      <div className="message-body">
        <div className="assistant-name">
          <strong>Axiom</strong>
          <span>Research assistant</span>
          {message.error && <b className="error-badge">REQUEST FAILED</b>}
        </div>
        <AnswerBody content={message.content} />
        {message.citations && message.citations.length > 0 && (
          <div className="citation-block">
            <div className="citation-heading"><FileText size={14} /> Retrieved evidence</div>
            <div className="citation-list">
              {message.citations.map((citation, index) => (
                <CitationCard citation={citation} index={index} key={`${citation.title}-${index}`} />
              ))}
            </div>
          </div>
        )}
        <div className="message-actions">
          <button onClick={() => { void copyAnswer(); }} aria-label="Copy answer" title="Copy answer">
            {copied ? <Check size={15} /> : <Copy size={15} />}{copied && <span>Copied</span>}
          </button>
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
  }, [messages]);

  return (
    <div className="messages-wrap">
      <div className="conversation-date"><span>RESEARCH LOG</span></div>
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
