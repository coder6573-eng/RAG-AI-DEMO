import { useMemo, useState } from 'react';
import {
  FlaskConical,
  LibraryBig,
  MessageSquareText,
  PanelLeftClose,
  Plus,
  Search,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import type { Conversation } from '../types';
import { Logo } from './Logo';

type SidebarProps = {
  conversations: Conversation[];
  activeId: string | null;
  sourceCount: number;
  onSelect: (id: string) => void;
  onNew: () => void;
  onOpenSources: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
};

export function Sidebar({
  conversations,
  activeId,
  sourceCount,
  onSelect,
  onNew,
  onOpenSources,
  onOpenSettings,
  onClose,
}: SidebarProps) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(
    () => conversations.filter((item) => item.title.toLowerCase().includes(query.toLowerCase())),
    [conversations, query],
  );
  const groups = ['Today', 'Previous 7 days'] as const;

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <button className="brand-button" onClick={onNew} aria-label="Axiom home">
          <Logo />
        </button>
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Close sidebar">
          <X size={19} />
        </button>
      </div>

      <button className="new-chat-button" onClick={onNew}>
        <span><Plus size={18} strokeWidth={2.2} /> New exploration</span>
        <kbd>⌘ K</kbd>
      </button>

      <label className="chat-search">
        <Search size={16} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search conversations"
          aria-label="Search conversations"
        />
        {query && (
          <button onClick={() => setQuery('')} aria-label="Clear search" type="button">
            <X size={14} />
          </button>
        )}
      </label>

      <div className="sidebar-scroll">
        {groups.map((group) => {
          const items = filtered.filter((item) => item.group === group);
          if (!items.length) return null;
          return (
            <section className="conversation-group" key={group}>
              <h2>{group}</h2>
              <div className="conversation-list">
                {items.map((conversation) => (
                  <button
                    className={`conversation-item ${activeId === conversation.id ? 'active' : ''}`}
                    key={conversation.id}
                    onClick={() => onSelect(conversation.id)}
                  >
                    <MessageSquareText size={16} />
                    <span>{conversation.title}</span>
                    {activeId === conversation.id && <i />}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
        {filtered.length === 0 && (
          <div className="empty-search">
            {conversations.length === 0 ? (
              <>
                <MessageSquareText size={20} />
                <p>No explorations yet</p>
                <span>Ask a question to start your research log.</span>
              </>
            ) : (
              <>
                <Search size={20} />
                <p>No conversations found</p>
                <span>Try a different search term.</span>
              </>
            )}
          </div>
        )}
      </div>

      <div className="sidebar-bottom">
        <button className="sidebar-nav-item" onClick={onOpenSources}>
          <LibraryBig size={18} />
          <span>Source library</span>
          <b>{sourceCount}</b>
        </button>
        <button className="sidebar-nav-item" onClick={onOpenSettings}>
          <Settings2 size={18} />
          <span>Agent settings</span>
        </button>

        <div className="exhibition-card">
          <span className="exhibition-icon"><FlaskConical size={19} /></span>
          <div>
            <strong>Science Exhibition</strong>
            <span><i /> Interactive workspace</span>
          </div>
          <Sparkles className="exhibition-spark" size={17} />
        </div>
        <div className="sidebar-meta">
          <span>AXIOM LAB / 2026</span>
          <PanelLeftClose size={15} />
        </div>
      </div>
    </aside>
  );
}
