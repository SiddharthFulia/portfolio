import { memo, useMemo, useState } from 'react';
import { Ellipsis, PanelLeftClose, Pencil, Pin, PinOff, Search, SquarePen, Trash2, X } from 'lucide-react';
import { Button } from '../ui';
import ConfirmDialog from './ConfirmDialog';
import IconBtn from './IconBtn';
import Menu from './Menu';
import { pinChat, refreshChats, removeChat, renameChat, session } from './state/session';
import { useStore } from './state/tinyStore';
import { groupChats } from './state/turns';

function RenameField({ chat, onDone }) {
  const [title, setTitle] = useState(chat.title);
  const finish = (save) => {
    const next = title.trim();
    if (save && next && next !== chat.title) renameChat(chat.chatId, next);
    onDone();
  };
  return (
    <input
      autoFocus
      className="sw-field sw-rename"
      value={title}
      maxLength={120}
      aria-label="Chat name"
      onFocus={(e) => e.target.select()}
      onChange={(e) => setTitle(e.target.value)}
      onBlur={() => finish(true)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') finish(true);
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
      }}
    />
  );
}

const ChatRow = memo(function ChatRow({ chat, current, onOpen, onDelete }) {
  const [renaming, setRenaming] = useState(false);
  if (renaming) return <li><RenameField chat={chat} onDone={() => setRenaming(false)} /></li>;
  return (
    <li className="sw-chat" data-current={current || undefined}>
      {/* A full address keeps the site's page crossfade out of chat switching. */}
      <a
        href={`${window.location.origin}/ai/chat/${encodeURIComponent(chat.chatId)}`}
        aria-current={current ? 'page' : undefined}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
          e.preventDefault();
          onOpen(chat.chatId);
        }}
      >
        <span title={chat.title || undefined}>{chat.title || 'New chat'}</span>
        {chat.activeRunId && <i className="sw-working" role="img" aria-label="Working" />}
      </a>
      <Menu
        label={`Options for ${chat.title}`}
        icon={Ellipsis}
        items={[
          { label: 'Rename', icon: Pencil, onSelect: () => setRenaming(true) },
          { label: chat.pinned ? 'Unpin' : 'Pin', icon: chat.pinned ? PinOff : Pin, onSelect: () => pinChat(chat.chatId, !chat.pinned) },
          { label: 'Delete', icon: Trash2, danger: true, onSelect: () => onDelete(chat) },
        ]}
      />
    </li>
  );
});

export default function ChatList({ currentId, onOpen, onNew, onCollapse }) {
  const { status, items, error } = useStore(session, (s) => s.chats);
  const [query, setQuery] = useState('');
  const [doomed, setDoomed] = useState(null);
  const groups = useMemo(() => groupChats(items, query), [items, query]);

  return (
    <div className="sw-list">
      <div className="sw-list-top">
        <Button className="sw-new" icon={<SquarePen size={16} strokeWidth={1.75} aria-hidden="true" />} onClick={onNew}>New chat</Button>
        {onCollapse && <IconBtn label="Hide chats" icon={PanelLeftClose} onClick={onCollapse} />}
      </div>
      {items.length > 0 && (
        <div className="sw-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" className="sw-field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chats" aria-label="Search chats" />
          {query && <IconBtn label="Clear search" icon={X} size={14} onClick={() => setQuery('')} />}
        </div>
      )}
      <nav className="sw-list-scroll show-scrollbar" aria-label="Chats" data-lenis-prevent>
        {status === 'loading' && <div className="sw-skeleton" aria-label="Loading chats">{[72, 54, 84, 62].map((w) => <i key={w} style={{ width: `${w}%` }} />)}</div>}
        {status === 'error' && <p className="sw-empty">{error} <Button size="small" onClick={refreshChats}>Try again</Button></p>}
        {status === 'ready' && !items.length && <p className="sw-empty">Your chats will be listed here.</p>}
        {query && items.length > 0 && !groups.length && <p className="sw-empty" role="status">No chat matches “{query}”.</p>}
        {groups.map((g) => (
          <section key={g.label}>
            <h3>{g.label}</h3>
            <ul>
              {g.items.map((c) => <ChatRow key={c.chatId} chat={c} current={c.chatId === currentId} onOpen={onOpen} onDelete={setDoomed} />)}
            </ul>
          </section>
        ))}
      </nav>
      <ConfirmDialog
        open={!!doomed}
        onClose={() => setDoomed(null)}
        title="Delete this chat?"
        action="Delete chat"
        onConfirm={async () => {
          await removeChat(doomed.chatId);
          if (doomed.chatId === currentId) onNew();
        }}
      >
        <p>“{doomed?.title}” and its answers will be gone for everyone in this workspace. Memory and documents stay.</p>
      </ConfirmDialog>
    </div>
  );
}
